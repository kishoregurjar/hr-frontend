import { isSolved, shuffle, slide } from "./engine.js";
import { createSessionSalt, mulberry32 } from "./rng.js";
import { sizeToDifficultyPreset } from "./config.js";

export function formatTimeMs(ms) {
  const totalSec = Math.max(0, Math.floor(ms / 1000));
  const mins = Math.floor(totalSec / 60);
  const secs = totalSec % 60;
  return `${mins}:${String(secs).padStart(2, "0")}`;
}

export function createInitialBoardState({
  n = 3,
  isAssessment = false,
  untimed = false,
  salt = 0,
  roundIndex = 0,
  totalRounds = 1,
  preserveResults = false,
  prevResults = [],
} = {}) {
  const preset = sizeToDifficultyPreset(n);
  const seed = createSessionSalt(`sliding:${n}:${roundIndex}:${salt}`);
  const rng = mulberry32(seed);
  const tiles = shuffle(n, rng);

  return {
    n,
    boardKey: `${n}-${seed}`,
    tiles,
    moves: 0,
    undosUsed: 0,
    elapsed: 0,
    timerStartedAt: null,
    questionStartedAt: Date.now(),
    timeLimitSeconds: preset.timeLimitSeconds,
    history: [],
    won: false,
    usedSolver: false,
    busy: false,
    started: false,
    statusMessage: "",
    isAssessment,
    untimed,
    sessionSalt: salt,
    roundIndex,
    totalRounds,
    assessmentResults: preserveResults ? prevResults : [],
    phase: "playing", // 'playing' | 'won' | 'timeout' | 'assessment_done'
  };
}

export const initialSlidingPuzzleState = createInitialBoardState({ n: 3 });

export function slidingPuzzleReducer(state, action) {
  switch (action.type) {
    case "NEW_GAME": {
      const n = Number(action.n ?? state.n);
      const salt = action.salt ?? createSessionSalt(`new:${n}`);
      return {
        ...createInitialBoardState({
          n,
          isAssessment: Boolean(action.isAssessment),
          untimed: Boolean(action.untimed),
          salt,
          roundIndex: action.roundIndex ?? 0,
          totalRounds: action.totalRounds ?? 1,
          preserveResults: Boolean(action.preserveResults),
          prevResults: state.assessmentResults,
        }),
        questionStartedAt: action.now ?? Date.now(),
      };
    }

    case "SLIDE": {
      if (state.won || state.phase !== "playing") return state;
      if (state.busy && !action.fromSolver) return state;

      const result = slide(state.tiles, state.n, action.index);
      if (!result) return state;

      const now = action.now || Date.now();
      const started = true;
      const timerStartedAt = state.started ? state.timerStartedAt : now;
      const nextMoves = state.moves + 1;
      const nextHistory = [...state.history, state.tiles.slice()];
      const won = isSolved(result.tiles);

      let finalElapsed = state.elapsed;
      if (won && timerStartedAt) {
        finalElapsed = state.elapsed + Math.max(0, now - timerStartedAt);
      }

      if (won && state.isAssessment) {
        const assessmentElapsed = state.untimed
          ? finalElapsed
          : Math.min(state.timeLimitSeconds * 1000, Math.max(0, now - state.questionStartedAt));

        return {
          ...state,
          tiles: result.tiles,
          moves: nextMoves,
          history: nextHistory,
          won: true,
          started,
          busy: false,
          timerStartedAt: null,
          elapsed: finalElapsed,
          phase: "won",
          statusMessage: `Solved in ${nextMoves} moves, ${formatTimeMs(assessmentElapsed)}`,
          assessmentResults: [
            ...state.assessmentResults,
            {
              roundNumber: state.roundIndex + 1,
              n: state.n,
              solved: true,
              timeSpentMs: assessmentElapsed,
              timeLimitSeconds: state.timeLimitSeconds,
              moves: nextMoves,
              undosUsed: state.undosUsed,
            },
          ],
        };
      }

      return {
        ...state,
        tiles: result.tiles,
        moves: nextMoves,
        history: nextHistory,
        won,
        started,
        busy: won ? false : state.busy,
        timerStartedAt: won ? null : timerStartedAt,
        elapsed: won ? finalElapsed : state.elapsed,
        phase: won ? "won" : "playing",
        statusMessage: won
          ? `Solved in ${nextMoves} moves, ${formatTimeMs(finalElapsed)}`
          : "",
      };
    }

    case "UNDO": {
      if (state.busy || state.won || state.phase !== "playing" || state.history.length === 0) {
        return state;
      }
      const prevTiles = state.history[state.history.length - 1];
      return {
        ...state,
        tiles: prevTiles.slice(),
        history: state.history.slice(0, -1),
        moves: state.moves + 1, // Undo increases move counter (no cheating)
        undosUsed: state.undosUsed + 1,
        statusMessage: "",
      };
    }

    case "SET_BUSY": {
      return {
        ...state,
        busy: Boolean(action.busy),
        usedSolver: action.usedSolver !== undefined ? Boolean(action.usedSolver) : state.usedSolver,
        statusMessage: action.statusMessage !== undefined ? action.statusMessage : state.statusMessage,
      };
    }

    case "SET_STATUS": {
      return {
        ...state,
        statusMessage: action.message || "",
      };
    }

    case "LOAD_SAVED": {
      const saved = action.saved;
      if (!saved) return state;
      const won = isSolved(saved.tiles);
      return {
        ...createInitialBoardState({ n: saved.n }),
        boardKey: `loaded-${saved.n}-${Date.now()}`,
        tiles: saved.tiles.slice(),
        moves: saved.moves,
        elapsed: saved.elapsed,
        started: saved.moves > 0 && !won,
        timerStartedAt: saved.moves > 0 && !won ? Date.now() : null,
        won,
        phase: won ? "won" : "playing",
        statusMessage: "Saved game loaded.",
      };
    }

    case "TIMEOUT": {
      if (!state.isAssessment || state.untimed || state.phase !== "playing") {
        return state;
      }
      return {
        ...state,
        busy: false,
        timerStartedAt: null,
        phase: "timeout",
        statusMessage: "Time up! Moving to next...",
        assessmentResults: [
          ...state.assessmentResults,
          {
            roundNumber: state.roundIndex + 1,
            n: state.n,
            solved: false,
            timeSpentMs: state.timeLimitSeconds * 1000,
            timeLimitSeconds: state.timeLimitSeconds,
            moves: state.moves,
            undosUsed: state.undosUsed,
          },
        ],
      };
    }

    case "NEXT_ASSESSMENT_ROUND": {
      if (!state.isAssessment) return state;
      const nextIdx = state.roundIndex + 1;
      if (nextIdx >= state.totalRounds) {
        return {
          ...state,
          phase: "assessment_done",
        };
      }
      return slidingPuzzleReducer(state, {
        type: "NEW_GAME",
        n: state.n,
        isAssessment: true,
        untimed: state.untimed,
        salt: state.sessionSalt,
        roundIndex: nextIdx,
        totalRounds: state.totalRounds,
        preserveResults: true,
        now: action.now,
      });
    }

    default:
      return state;
  }
}
