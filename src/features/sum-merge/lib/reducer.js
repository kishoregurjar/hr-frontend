import { EMPTY } from "./constants.js";
import {
  DEFAULT_ASSESSMENT_LEVEL_COUNT,
  START_TIMER_ON_FIRST_MOVE,
  buildLevelConfig,
  normalizeDifficulty,
} from "./config.js";
import { generateSumMergePuzzle } from "./generator.js";
import {
  createSessionSalt,
  getDailySeed,
  getLevelSeed,
} from "./rng.js";
import {
  applyMove,
  areOrthogonalAdjacent,
  canMerge,
  getTilesLeft,
  isDeadEnd,
  isValidMove,
  isWon,
} from "./rules.js";

function createTileCells(board, seedPrefix = "t") {
  return board.map((value, idx) =>
    value === EMPTY ? null : { id: `${seedPrefix}-${idx}-${value}`, value }
  );
}

function valuesFromCells(cells) {
  return cells.map((cell) => (cell ? cell.value : EMPTY));
}

export function buildPuzzleState({
  mode = "play",
  difficulty = "easy",
  levelNumber = 1,
  salt = 0,
  isAssessment = false,
  untimed = false,
}) {
  const normDiff = normalizeDifficulty(difficulty, !isAssessment);
  let seed;
  if (isAssessment) {
    seed = createSessionSalt(`assessment:${normDiff}:${levelNumber}:${salt}`);
  } else if (mode === "daily") {
    seed = getDailySeed();
  } else if (mode === "unlimited") {
    seed = createSessionSalt(`unlimited:${normDiff}:${salt}`);
  } else {
    seed = getLevelSeed(normDiff, levelNumber);
  }

  const levelConfig = buildLevelConfig(normDiff, levelNumber, seed);
  const puzzle = generateSumMergePuzzle(levelConfig, seed);
  const cells = createTileCells(puzzle.board, `${seed}`);

  return {
    mode,
    difficulty: normDiff,
    levelNumber,
    size: puzzle.size,
    targetTotal: puzzle.targetTotal,
    timeLimitSeconds: levelConfig.timeLimitSeconds,
    seed,
    initialBoard: puzzle.board.slice(),
    initialCells: cells.map((c) => (c ? { ...c } : null)),
    solution: puzzle.solution,
    cells,
    board: puzzle.board.slice(),
    history: [],
    exitingTiles: [],
    selectedIndex: null,
    popIndex: null,
    shakeIndex: null,
    hintMove: null,
    toastMessage: null,
    moves: 0,
    hintsUsed: 0,
    undosUsed: 0,
    restartsUsed: 0,
    deadEnd: false,
    won: false,
    phase: "playing", // 'playing' | 'won' | 'timeout' | 'assessment_done'
    timerRunning: !START_TIMER_ON_FIRST_MOVE && !untimed,
    elapsedMs: 0,
    timerStartedAt: !START_TIMER_ON_FIRST_MOVE ? Date.now() : null,
    questionStartedAt: Date.now(),
  };
}

export const initialSumMergeState = {
  ...buildPuzzleState({ mode: "play", difficulty: "easy", levelNumber: 1 }),
  isAssessment: false,
  untimed: false,
  sessionSalt: 0,
  assessmentRoundIndex: 0,
  assessmentTotalRounds: DEFAULT_ASSESSMENT_LEVEL_COUNT,
  assessmentResults: [],
  exitingCounter: 0,
};

export function sumMergeReducer(state, action) {
  switch (action.type) {
    case "LOAD_BOARD": {
      const {
        mode = state.mode,
        difficulty = state.difficulty,
        levelNumber = 1,
        isAssessment = false,
        untimed = false,
        salt = createSessionSalt(difficulty),
        assessmentRoundIndex = 0,
        assessmentTotalRounds = DEFAULT_ASSESSMENT_LEVEL_COUNT,
        preserveAssessmentResults = false,
      } = action;

      const fresh = buildPuzzleState({
        mode,
        difficulty,
        levelNumber,
        salt,
        isAssessment,
        untimed,
      });

      return {
        ...state,
        ...fresh,
        isAssessment,
        untimed,
        sessionSalt: salt,
        assessmentRoundIndex,
        assessmentTotalRounds,
        assessmentResults: preserveAssessmentResults ? state.assessmentResults : [],
        questionStartedAt: action.now ?? fresh.questionStartedAt,
        timerStartedAt: !START_TIMER_ON_FIRST_MOVE ? (action.now ?? fresh.questionStartedAt) : null,
      };
    }

    case "RESTORE_SAVED": {
      const saved = action.activeGame;
      if (!saved) return state;
      const cells = createTileCells(saved.board, `saved-${saved.seed}`);
      const initialCells = createTileCells(saved.initialBoard, `init-${saved.seed}`);
      const levelConfig = buildLevelConfig(saved.difficulty, saved.levelNumber, saved.seed);
      const won = isWon(saved.board);
      const deadEnd = !won && isDeadEnd(saved.board, saved.size);

      return {
        ...state,
        mode: saved.mode || "play",
        difficulty: saved.difficulty,
        levelNumber: saved.levelNumber,
        size: saved.size,
        targetTotal: saved.targetTotal,
        timeLimitSeconds: levelConfig.timeLimitSeconds,
        seed: saved.seed,
        initialBoard: saved.initialBoard.slice(),
        initialCells,
        solution: saved.solution || [],
        cells,
        board: saved.board.slice(),
        history: (saved.historyBoards || []).map((hb) => ({
          cells: createTileCells(hb, `hist-${saved.seed}`),
          board: hb.slice(),
        })),
        exitingTiles: [],
        selectedIndex: null,
        popIndex: null,
        shakeIndex: null,
        hintMove: null,
        toastMessage: null,
        moves: saved.moves || 0,
        hintsUsed: saved.hintsUsed || 0,
        undosUsed: saved.undosUsed || 0,
        deadEnd,
        won,
        phase: won ? "won" : "playing",
        timerRunning: false,
        elapsedMs: saved.elapsedMs || 0,
        timerStartedAt: null,
      };
    }

    case "SELECT": {
      if (state.phase !== "playing") return state;
      const idx = action.index;
      const clickedCell = state.cells[idx];

      if (!clickedCell) {
        return state.selectedIndex !== null ? { ...state, selectedIndex: null } : state;
      }

      if (state.selectedIndex === idx) {
        return { ...state, selectedIndex: null, shakeIndex: null };
      }

      if (state.selectedIndex === null) {
        return { ...state, selectedIndex: idx, shakeIndex: null };
      }

      // If valid adjacent merge target -> execute merge immediately
      if (isValidMove(state.board, state.selectedIndex, idx, state.size)) {
        return sumMergeReducer(state, {
          type: "MERGE",
          fromIndex: state.selectedIndex,
          toIndex: idx,
          now: action.now,
        });
      }

      // Equal-value but non-adjacent tile feedback: brief shake + switch selection
      const selectedVal = state.board[state.selectedIndex];
      const clickedVal = state.board[idx];
      const equalNonAdjacent =
        canMerge(selectedVal, clickedVal) &&
        !areOrthogonalAdjacent(state.selectedIndex, idx, state.size);

      return {
        ...state,
        selectedIndex: idx,
        shakeIndex: equalNonAdjacent ? idx : null,
      };
    }

    case "MERGE": {
      if (state.phase !== "playing") return state;
      const { fromIndex, toIndex } = action;
      if (!isValidMove(state.board, fromIndex, toIndex, state.size)) {
        return { ...state, selectedIndex: null };
      }

      const now = action.now || Date.now();
      const sourceCell = state.cells[fromIndex];
      const targetCell = state.cells[toIndex];
      if (!sourceCell || !targetCell) return state;

      const nextBoard = applyMove(state.board, fromIndex, toIndex);
      const nextCells = state.cells.map((c) => (c ? { ...c } : null));
      nextCells[toIndex] = { id: targetCell.id, value: nextBoard[toIndex] };
      nextCells[fromIndex] = null;

      const nextMoves = state.moves + 1;
      const won = isWon(nextBoard);
      const deadEnd = !won && isDeadEnd(nextBoard, state.size);

      let nextElapsedMs = state.elapsedMs;
      if (!state.timerRunning && START_TIMER_ON_FIRST_MOVE && !state.untimed) {
        // First move starts the stopwatch cleanly
        nextElapsedMs = state.elapsedMs;
      } else if (state.timerRunning && state.timerStartedAt) {
        nextElapsedMs = state.elapsedMs + Math.max(0, now - state.timerStartedAt);
      }

      const nextExitingKey = state.exitingCounter + 1;
      const exitingTile = {
        key: `${sourceCell.id}-exit-${nextExitingKey}`,
        value: sourceCell.value,
        fromIndex,
        toIndex,
      };

      const baseNext = {
        ...state,
        history: [
          ...state.history,
          {
            cells: state.cells.map((c) => (c ? { ...c } : null)),
            board: state.board.slice(),
          },
        ],
        cells: nextCells,
        board: nextBoard,
        exitingTiles: [...state.exitingTiles.slice(-6), exitingTile],
        exitingCounter: nextExitingKey,
        selectedIndex: null,
        popIndex: toIndex,
        shakeIndex: null,
        hintMove: null,
        toastMessage: null,
        moves: nextMoves,
        deadEnd,
        won,
        timerRunning: won ? false : !state.untimed,
        elapsedMs: won ? nextElapsedMs : state.elapsedMs,
        timerStartedAt: won
          ? null
          : state.timerRunning && state.timerStartedAt
          ? state.timerStartedAt
          : now,
      };

      if (won && state.isAssessment) {
        const finalMs = state.timerStartedAt
          ? state.elapsedMs + Math.max(0, now - state.timerStartedAt)
          : nextElapsedMs;
        return {
          ...baseNext,
          phase: "won",
          elapsedMs: finalMs,
          assessmentResults: [
            ...state.assessmentResults,
            {
              levelNumber: state.assessmentRoundIndex + 1,
              size: state.size,
              targetTotal: state.targetTotal,
              solved: true,
              timeSpentMs: state.untimed
                ? finalMs
                : Math.min(state.timeLimitSeconds * 1000, finalMs),
              timeLimitSeconds: state.timeLimitSeconds,
              moves: nextMoves,
              hintsUsed: state.hintsUsed,
              undosUsed: state.undosUsed,
              restartsUsed: state.restartsUsed,
            },
          ],
        };
      }

      return {
        ...baseNext,
        phase: won ? "won" : "playing",
      };
    }

    case "CLEAR_EXITING": {
      return {
        ...state,
        exitingTiles: state.exitingTiles.filter((t) => t.key !== action.key),
      };
    }

    case "CLEAR_EFFECTS": {
      return {
        ...state,
        popIndex: null,
        shakeIndex: null,
      };
    }

    case "UNDO": {
      if (state.phase !== "playing" || state.history.length === 0) return state;
      const last = state.history[state.history.length - 1];
      const nextBoard = last.board.slice();
      return {
        ...state,
        cells: last.cells.map((c) => (c ? { ...c } : null)),
        board: nextBoard,
        history: state.history.slice(0, -1),
        selectedIndex: null,
        popIndex: null,
        shakeIndex: null,
        hintMove: null,
        deadEnd: isDeadEnd(nextBoard, state.size),
        undosUsed: state.undosUsed + 1,
      };
    }

    case "APPLY_HINT": {
      if (state.phase !== "playing") return state;
      const { stepsBack = 0, hintMove = null, toastMessage = null } = action;
      if (stepsBack <= 0) {
        return {
          ...state,
          hintMove,
          toastMessage,
          hintsUsed: hintMove ? state.hintsUsed + 1 : state.hintsUsed,
        };
      }

      const targetHistIndex = Math.max(0, state.history.length - stepsBack);
      const snapshot =
        targetHistIndex === 0 && stepsBack >= state.history.length
          ? {
              cells: state.initialCells.map((c) => (c ? { ...c } : null)),
              board: state.initialBoard.slice(),
            }
          : state.history[targetHistIndex];

      const restoredBoard = snapshot ? snapshot.board.slice() : state.board.slice();
      const restoredCells = snapshot
        ? snapshot.cells.map((c) => (c ? { ...c } : null))
        : state.cells;

      return {
        ...state,
        cells: restoredCells,
        board: restoredBoard,
        history: state.history.slice(0, targetHistIndex),
        selectedIndex: null,
        hintMove,
        toastMessage: toastMessage || "Went back to your last good move",
        deadEnd: isDeadEnd(restoredBoard, state.size),
        hintsUsed: state.hintsUsed + 1,
        undosUsed: state.undosUsed + stepsBack,
      };
    }

    case "MARK_DEAD_END": {
      if (state.phase !== "playing") return state;
      return {
        ...state,
        deadEnd: Boolean(action.deadEnd),
      };
    }

    case "DISMISS_TOAST": {
      return { ...state, toastMessage: null };
    }

    case "RESTART": {
      const now = action.now || Date.now();
      const keepAssessmentClock = state.isAssessment;
      return {
        ...state,
        cells: state.initialCells.map((c) => (c ? { ...c } : null)),
        board: state.initialBoard.slice(),
        history: [],
        exitingTiles: [],
        selectedIndex: null,
        popIndex: null,
        shakeIndex: null,
        hintMove: null,
        toastMessage: null,
        moves: 0,
        restartsUsed: state.restartsUsed + 1,
        deadEnd: false,
        won: false,
        phase: "playing",
        elapsedMs: keepAssessmentClock ? state.elapsedMs : 0,
        timerRunning: keepAssessmentClock
          ? state.timerRunning
          : !START_TIMER_ON_FIRST_MOVE && !state.untimed,
        timerStartedAt: keepAssessmentClock
          ? state.timerStartedAt
          : !START_TIMER_ON_FIRST_MOVE
          ? now
          : null,
        questionStartedAt: keepAssessmentClock ? state.questionStartedAt : now,
      };
    }

    case "PAUSE_TIMER": {
      if (!state.timerRunning || !state.timerStartedAt) return state;
      const now = action.now || Date.now();
      return {
        ...state,
        timerRunning: false,
        elapsedMs: state.elapsedMs + Math.max(0, now - state.timerStartedAt),
        timerStartedAt: null,
      };
    }

    case "RESUME_TIMER": {
      if (state.phase !== "playing" || state.timerRunning || state.untimed) return state;
      if (START_TIMER_ON_FIRST_MOVE && state.moves === 0) return state;
      return {
        ...state,
        timerRunning: true,
        timerStartedAt: action.now || Date.now(),
      };
    }

    case "TIMEOUT": {
      if (state.phase !== "playing" || !state.isAssessment || state.untimed) return state;
      return {
        ...state,
        selectedIndex: null,
        hintMove: null,
        timerRunning: false,
        timerStartedAt: null,
        phase: "timeout",
        assessmentResults: [
          ...state.assessmentResults,
          {
            levelNumber: state.assessmentRoundIndex + 1,
            size: state.size,
            targetTotal: state.targetTotal,
            solved: false,
            timeSpentMs: state.timeLimitSeconds * 1000,
            timeLimitSeconds: state.timeLimitSeconds,
            moves: state.moves,
            hintsUsed: state.hintsUsed,
            undosUsed: state.undosUsed,
            restartsUsed: state.restartsUsed,
          },
        ],
      };
    }

    case "NEXT_ASSESSMENT_LEVEL": {
      if (!state.isAssessment) return state;
      const nextRound = state.assessmentRoundIndex + 1;
      if (nextRound >= state.assessmentTotalRounds) {
        return {
          ...state,
          phase: "assessment_done",
          selectedIndex: null,
        };
      }
      return sumMergeReducer(state, {
        type: "LOAD_BOARD",
        mode: "assessment",
        difficulty: state.difficulty,
        levelNumber: nextRound + 1,
        isAssessment: true,
        untimed: state.untimed,
        salt: state.sessionSalt,
        assessmentRoundIndex: nextRound,
        assessmentTotalRounds: state.assessmentTotalRounds,
        preserveAssessmentResults: true,
        now: action.now,
      });
    }

    default:
      return state;
  }
}

export { getTilesLeft, valuesFromCells };
