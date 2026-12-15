import { STORAGE_VERSION } from "./config.js";

const STORAGE_KEY = "hirequest_sum_merge_state";

export const DEFAULT_SAVED_PROGRESS = Object.freeze({
  version: STORAGE_VERSION,
  unlockedLevels: {
    easy: 1,
    medium: 1,
    hard: 1,
    expert: 1,
  },
  bestTimesMs: {},
  dailyCompleted: {},
  activeGame: null,
});

function isValidNumberBoard(board, size) {
  if (!Array.isArray(board) || board.length !== size * size) return false;
  return board.every((v) => typeof v === "number" && Number.isInteger(v));
}

export function validateSavedPayload(raw) {
  if (!raw || typeof raw !== "object" || raw.version !== STORAGE_VERSION) {
    return null;
  }

  const safeUnlocked = {
    easy: Math.max(1, Number(raw.unlockedLevels?.easy) || 1),
    medium: Math.max(1, Number(raw.unlockedLevels?.medium) || 1),
    hard: Math.max(1, Number(raw.unlockedLevels?.hard) || 1),
    expert: Math.max(1, Number(raw.unlockedLevels?.expert) || 1),
  };

  let safeActive = null;
  if (raw.activeGame && typeof raw.activeGame === "object") {
    const g = raw.activeGame;
    const size = Number(g.size);
    if (
      Number.isInteger(size) &&
      size >= 3 &&
      size <= 6 &&
      isValidNumberBoard(g.board, size) &&
      isValidNumberBoard(g.initialBoard, size)
    ) {
      safeActive = {
        mode: g.mode === "daily" || g.mode === "unlimited" ? g.mode : "play",
        difficulty: g.difficulty || "easy",
        levelNumber: Math.max(1, Number(g.levelNumber) || 1),
        size,
        seed: Number(g.seed) || 1,
        targetTotal: Number(g.targetTotal) || 32,
        board: g.board.slice(),
        initialBoard: g.initialBoard.slice(),
        solution: Array.isArray(g.solution) ? g.solution : [],
        historyBoards: Array.isArray(g.historyBoards)
          ? g.historyBoards.filter((b) => isValidNumberBoard(b, size))
          : [],
        elapsedMs: Math.max(0, Number(g.elapsedMs) || 0),
        moves: Math.max(0, Number(g.moves) || 0),
        hintsUsed: Math.max(0, Number(g.hintsUsed) || 0),
        undosUsed: Math.max(0, Number(g.undosUsed) || 0),
      };
    }
  }

  return {
    version: STORAGE_VERSION,
    unlockedLevels: safeUnlocked,
    bestTimesMs:
      raw.bestTimesMs && typeof raw.bestTimesMs === "object" ? { ...raw.bestTimesMs } : {},
    dailyCompleted:
      raw.dailyCompleted && typeof raw.dailyCompleted === "object"
        ? { ...raw.dailyCompleted }
        : {},
    activeGame: safeActive,
  };
}

export function loadSumMergeProgress() {
  if (typeof window === "undefined") {
    return { ...DEFAULT_SAVED_PROGRESS };
  }
  try {
    const rawText = window.localStorage.getItem(STORAGE_KEY);
    if (!rawText) return { ...DEFAULT_SAVED_PROGRESS };
    const parsed = JSON.parse(rawText);
    return validateSavedPayload(parsed) || { ...DEFAULT_SAVED_PROGRESS };
  } catch {
    return { ...DEFAULT_SAVED_PROGRESS };
  }
}

export function saveSumMergeProgress(payload) {
  if (typeof window === "undefined") return;
  try {
    const clean = validateSavedPayload({
      ...payload,
      version: STORAGE_VERSION,
    });
    if (!clean) return;
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(clean));
  } catch {
    // Ignore storage quota or private-mode errors
  }
}
