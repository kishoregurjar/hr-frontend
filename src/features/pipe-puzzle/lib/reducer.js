import {
  DEFAULT_TEST_DIFFICULTY,
  getLevelsForMode,
  normalizeDifficulty,
} from "./config.js";
import { generatePipePuzzle } from "./generator.js";
import { validatePipePath } from "./validate.js";
import { TILE_KIND } from "./constants.js";

export function hashSeedString(input) {
  const str = String(input || "");
  let hash = 2166136261 >>> 0;
  for (let i = 0; i < str.length; i++) {
    hash ^= str.charCodeAt(i);
    hash = Math.imul(hash, 16777619) >>> 0;
  }
  return hash >>> 0;
}

export function createSessionSalt(seedContext = "") {
  let randomPart = 0;
  if (typeof globalThis !== "undefined" && globalThis.crypto?.getRandomValues) {
    const buf = new Uint32Array(1);
    globalThis.crypto.getRandomValues(buf);
    randomPart = buf[0] >>> 0;
  } else {
    randomPart = Math.floor(Math.random() * 0xffffffff) >>> 0;
  }
  const timePart = (Date.now() ^ Math.floor(performance?.now?.() || 0)) >>> 0;
  const contextHash = seedContext ? hashSeedString(seedContext) : 0;
  return (randomPart ^ timePart ^ contextHash ^ 0x9e3779b9) >>> 0 || 1;
}

export function makeSeed(mode, questionIndex, salt = 0) {
  const base = mode === "test" ? 900000 : 100000;
  const mixedSalt = Math.imul((Number(salt) >>> 0) + 1, 2654435761) >>> 0;
  return (base + questionIndex * 7919 + mixedSalt) >>> 0;
}

export function buildQuestionState(mode, levels, questionIndex, salt) {
  const levelConfig = levels[questionIndex];
  const seed = makeSeed(mode, questionIndex, salt);
  const puzzle = generatePipePuzzle(levelConfig, seed);
  return {
    questionIndex,
    levelConfig,
    grid: puzzle.grid,
    solvedGrid: puzzle.solvedGrid,
    gridSize: puzzle.gridSize,
    optimalMoves: puzzle.optimalMoves || 2,
    selectedIndex: null,
    moves: 0,
    history: [],
    solvedPath: [],
    questionStartedAt: Date.now(),
    phase: "playing",
  };
}

export const initialPipePuzzleState = {
  mode: "practice",
  difficulty: DEFAULT_TEST_DIFFICULTY,
  untimed: false,
  levels: getLevelsForMode("practice"),
  phase: "start", // 'start' | 'playing' | 'solving' | 'timeout' | 'results'
  questionIndex: 0,
  levelConfig: null,
  grid: [],
  solvedGrid: [],
  gridSize: 5,
  optimalMoves: 2,
  selectedIndex: null,
  moves: 0,
  history: [],
  solvedPath: [],
  questionStartedAt: 0,
  questionResults: [],
  sessionSalt: 0,
};

export function pipePuzzleReducer(state, action) {
  switch (action.type) {
    case "START_MODE": {
      const mode = action.mode === "test" ? "test" : "practice";
      const difficulty = normalizeDifficulty(action.difficulty ?? state.difficulty);
      const untimed = Boolean(action.untimed);
      const salt =
        action.salt !== undefined && action.salt !== null
          ? Number(action.salt) >>> 0
          : createSessionSalt(action.seedContext);
      const levels = getLevelsForMode(mode, difficulty, salt);
      const qState = buildQuestionState(mode, levels, 0, salt);
      return {
        ...initialPipePuzzleState,
        mode,
        difficulty,
        untimed,
        levels,
        sessionSalt: salt,
        questionResults: [],
        ...qState,
        questionStartedAt: action.now ?? qState.questionStartedAt,
      };
    }

    case "SELECT": {
      if (state.phase !== "playing") return state;
      const idx = action.index;
      const tile = state.grid[idx];
      if (!tile || tile.fixed || tile.kind !== TILE_KIND.PIPE) {
        return state;
      }

      if (state.selectedIndex === idx) {
        return { ...state, selectedIndex: null };
      }

      if (state.selectedIndex === null) {
        return { ...state, selectedIndex: idx };
      }

      return pipePuzzleReducer(state, {
        type: "SWAP",
        fromIndex: state.selectedIndex,
        toIndex: idx,
        now: action.now,
      });
    }

    case "SWAP": {
      if (state.phase !== "playing") return state;
      const { fromIndex, toIndex } = action;
      if (
        fromIndex === null ||
        toIndex === null ||
        fromIndex === undefined ||
        toIndex === undefined ||
        fromIndex === toIndex
      ) {
        return { ...state, selectedIndex: null };
      }

      const fromTile = state.grid[fromIndex];
      const toTile = state.grid[toIndex];
      if (
        !fromTile ||
        !toTile ||
        fromTile.fixed ||
        toTile.fixed ||
        fromTile.kind !== TILE_KIND.PIPE ||
        toTile.kind !== TILE_KIND.PIPE
      ) {
        return { ...state, selectedIndex: null };
      }

      const nextGrid = [...state.grid];
      nextGrid[fromIndex] = toTile;
      nextGrid[toIndex] = fromTile;

      const nextMoves = state.moves + 1;
      const nextHistory = [...state.history, state.grid];
      const validation = validatePipePath(nextGrid, state.gridSize);

      if (validation.solved) {
        const now = action.now || Date.now();
        const timeLimitSeconds = state.levelConfig?.timeLimitSeconds || 22;
        const maxMs = timeLimitSeconds * 1000;
        const rawElapsedMs = Math.max(0, now - state.questionStartedAt);
        const timeSpentMs = state.untimed ? rawElapsedMs : Math.min(maxMs, rawElapsedMs);

        return {
          ...state,
          grid: nextGrid,
          selectedIndex: null,
          moves: nextMoves,
          history: nextHistory,
          phase: "solving",
          solvedPath: validation.pathCells,
          questionResults: [
            ...state.questionResults,
            {
              questionNumber: state.questionIndex + 1,
              gridSize: state.gridSize,
              difficulty: state.levelConfig?.difficulty || state.difficulty,
              solved: true,
              timeSpentMs,
              timeLimitSeconds,
              moves: nextMoves,
              optimalMoves: state.optimalMoves || 2,
            },
          ],
        };
      }

      return {
        ...state,
        grid: nextGrid,
        selectedIndex: null,
        moves: nextMoves,
        history: nextHistory,
      };
    }

    case "UNDO": {
      if (state.phase !== "playing" || state.history.length === 0) return state;
      const previousGrid = state.history[state.history.length - 1];
      return {
        ...state,
        grid: previousGrid,
        history: state.history.slice(0, -1),
        selectedIndex: null,
      };
    }

    case "TIMEOUT": {
      if (state.phase !== "playing" || state.untimed) return state;
      const timeLimitSeconds = state.levelConfig?.timeLimitSeconds || 22;
      const maxMs = timeLimitSeconds * 1000;
      return {
        ...state,
        selectedIndex: null,
        phase: "timeout",
        questionResults: [
          ...state.questionResults,
          {
            questionNumber: state.questionIndex + 1,
            gridSize: state.gridSize,
            difficulty: state.levelConfig?.difficulty || state.difficulty,
            solved: false,
            timeSpentMs: maxMs,
            timeLimitSeconds,
            moves: state.moves,
            optimalMoves: state.optimalMoves || 2,
          },
        ],
      };
    }

    case "NEXT": {
      if (state.phase !== "solving" && state.phase !== "timeout") return state;
      const nextIndex = state.questionIndex + 1;
      if (nextIndex >= state.levels.length) {
        return {
          ...state,
          phase: "results",
          selectedIndex: null,
        };
      }
      const nextQState = buildQuestionState(
        state.mode,
        state.levels,
        nextIndex,
        state.sessionSalt
      );
      return {
        ...state,
        ...nextQState,
        questionStartedAt: action.now ?? nextQState.questionStartedAt,
      };
    }

    case "RESET": {
      return {
        ...initialPipePuzzleState,
        mode: state.mode,
        difficulty: state.difficulty,
        untimed: state.untimed,
        levels: getLevelsForMode(state.mode, state.difficulty),
      };
    }

    default:
      return state;
  }
}
