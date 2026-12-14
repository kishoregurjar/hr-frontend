import { mulberry32, shuffleWithRng } from "./rng.js";

export const PRACTICE_COUNT = 3;
export const TEST_COUNT = 10;

export const PIPE_DIFFICULTIES = Object.freeze(["easy", "medium", "hard"]);
export const DEFAULT_TEST_DIFFICULTY = "medium";

export const DEFAULT_PRACTICE_TIME_LIMIT_SECONDS = 30;
export const DEFAULT_TEST_TIME_LIMIT_SECONDS = 20;

export const DOT_ANIMATION_DURATION_MS = 1200;
export const POST_SOLVE_DELAY_MS = 800;
export const POST_TIMEOUT_DELAY_MS = 900;
export const SWAP_ANIMATION_DURATION_MS = 190;

export function normalizeDifficulty(difficulty) {
  const raw = String(difficulty || "").toLowerCase().trim();
  if (raw === "easy" || raw === "medium" || raw === "hard") {
    return raw;
  }
  return DEFAULT_TEST_DIFFICULTY;
}

/**
 * Practice mode levels (3 questions):
 * Q1: easy (5x5, high empty ratio, short path)
 * Q2: medium (5x5, dense distractors)
 * Q3: harder (6x6)
 */
export const PRACTICE_LEVELS = Object.freeze([
  {
    level: 1,
    difficulty: "easy",
    gridSize: 5,
    emptyRatio: 0.72,
    minPathLength: 7,
    timeLimitSeconds: DEFAULT_PRACTICE_TIME_LIMIT_SECONDS,
    instruction: "Swap the tiles to connect the start and end of the pipe.",
  },
  {
    level: 2,
    difficulty: "medium",
    gridSize: 5,
    emptyRatio: 0.08,
    minPathLength: 10,
    timeLimitSeconds: DEFAULT_PRACTICE_TIME_LIMIT_SECONDS,
    instruction: "Swap the tiles to connect the start and end of the pipe.",
  },
  {
    level: 3,
    difficulty: "hard",
    gridSize: 6,
    emptyRatio: 0.14,
    minPathLength: 13,
    timeLimitSeconds: DEFAULT_PRACTICE_TIME_LIMIT_SECONDS,
    instruction: "Swap the tiles to connect the start and end of the pipe.",
  },
]);

/**
 * Test mode presets calibrated to HireQuest's 3-tier difficulty system:
 * - easy:   5 levels (5x5 grids, higher empty ratio, 22s/Q) -> fits 2.0 min budget
 * - medium: 7 levels (5x5 -> 6x6 grids, moderate distractors, 22s/Q) -> fits 3.5 min budget
 * - hard:  10 levels (6x6 -> 7x7 grids, dense distractors, 20s/Q) -> fits 5.0 min budget
 */
export const DIFFICULTY_LEVELS = Object.freeze({
  easy: Object.freeze([
    { tier: 1, difficulty: "easy", gridSize: 5, emptyRatio: 0.45, minPathLength: 6, timeLimitSeconds: 22 },
    { tier: 1, difficulty: "easy", gridSize: 5, emptyRatio: 0.38, minPathLength: 7, timeLimitSeconds: 22 },
    { tier: 2, difficulty: "easy", gridSize: 5, emptyRatio: 0.32, minPathLength: 8, timeLimitSeconds: 22 },
    { tier: 2, difficulty: "easy", gridSize: 5, emptyRatio: 0.28, minPathLength: 8, timeLimitSeconds: 22 },
    { tier: 3, difficulty: "easy", gridSize: 5, emptyRatio: 0.22, minPathLength: 9, timeLimitSeconds: 22 },
  ]),
  medium: Object.freeze([
    { tier: 1, difficulty: "medium", gridSize: 5, emptyRatio: 0.26, minPathLength: 8, timeLimitSeconds: 22 },
    { tier: 1, difficulty: "medium", gridSize: 5, emptyRatio: 0.18, minPathLength: 9, timeLimitSeconds: 22 },
    { tier: 1, difficulty: "medium", gridSize: 5, emptyRatio: 0.10, minPathLength: 11, timeLimitSeconds: 22 },
    { tier: 2, difficulty: "medium", gridSize: 6, emptyRatio: 0.24, minPathLength: 11, timeLimitSeconds: 22 },
    { tier: 2, difficulty: "medium", gridSize: 6, emptyRatio: 0.16, minPathLength: 13, timeLimitSeconds: 22 },
    { tier: 3, difficulty: "medium", gridSize: 6, emptyRatio: 0.12, minPathLength: 14, timeLimitSeconds: 22 },
    { tier: 3, difficulty: "medium", gridSize: 6, emptyRatio: 0.08, minPathLength: 15, timeLimitSeconds: 22 },
  ]),
  hard: Object.freeze([
    { tier: 1, difficulty: "hard", gridSize: 6, emptyRatio: 0.20, minPathLength: 12, timeLimitSeconds: 20 },
    { tier: 1, difficulty: "hard", gridSize: 6, emptyRatio: 0.14, minPathLength: 13, timeLimitSeconds: 20 },
    { tier: 1, difficulty: "hard", gridSize: 6, emptyRatio: 0.10, minPathLength: 14, timeLimitSeconds: 20 },
    { tier: 2, difficulty: "hard", gridSize: 6, emptyRatio: 0.06, minPathLength: 15, timeLimitSeconds: 20 },
    { tier: 2, difficulty: "hard", gridSize: 6, emptyRatio: 0.05, minPathLength: 16, timeLimitSeconds: 20 },
    { tier: 2, difficulty: "hard", gridSize: 7, emptyRatio: 0.20, minPathLength: 15, timeLimitSeconds: 20 },
    { tier: 2, difficulty: "hard", gridSize: 7, emptyRatio: 0.14, minPathLength: 17, timeLimitSeconds: 20 },
    { tier: 3, difficulty: "hard", gridSize: 7, emptyRatio: 0.10, minPathLength: 18, timeLimitSeconds: 20 },
    { tier: 3, difficulty: "hard", gridSize: 7, emptyRatio: 0.06, minPathLength: 19, timeLimitSeconds: 20 },
    { tier: 3, difficulty: "hard", gridSize: 7, emptyRatio: 0.05, minPathLength: 20, timeLimitSeconds: 20 },
  ]),
});

// Preserved for backward compatibility (full 10-question progression = Hard set)
export const TEST_LEVELS = DIFFICULTY_LEVELS.hard;

export const DIFFICULTY_META = Object.freeze({
  easy: {
    label: "Easy",
    questionCount: DIFFICULTY_LEVELS.easy.length,
    gridSummary: "5×5",
    timePerQuestion: 22,
  },
  medium: {
    label: "Medium",
    questionCount: DIFFICULTY_LEVELS.medium.length,
    gridSummary: "5×5 – 6×6",
    timePerQuestion: 22,
  },
  hard: {
    label: "Hard",
    questionCount: DIFFICULTY_LEVELS.hard.length,
    gridSummary: "6×6 – 7×7",
    timePerQuestion: 20,
  },
});

/**
 * Shuffles questions within each difficulty tier using `salt` so adjacent assessments
 * with the same difficulty never receive an identical puzzle sequence, while preserving
 * overall progression from warm-up tiers to harder tiers.
 */
export function getLevelsForMode(mode, difficulty = DEFAULT_TEST_DIFFICULTY, salt = 0) {
  if (mode !== "test") {
    return PRACTICE_LEVELS.slice(0, PRACTICE_COUNT);
  }

  const normalized = normalizeDifficulty(difficulty);
  const baseLevels = DIFFICULTY_LEVELS[normalized] || DIFFICULTY_LEVELS.medium;

  if (!salt) {
    return baseLevels.map((lvl, idx) => ({ ...lvl, level: idx + 1 }));
  }

  const rng = mulberry32(Number(salt) >>> 0);
  const tierGroups = new Map();
  for (const lvl of baseLevels) {
    const t = lvl.tier || 1;
    if (!tierGroups.has(t)) tierGroups.set(t, []);
    tierGroups.get(t).push(lvl);
  }

  const sortedTiers = Array.from(tierGroups.keys()).sort((a, b) => a - b);
  const ordered = [];
  for (const t of sortedTiers) {
    ordered.push(...shuffleWithRng(tierGroups.get(t), rng));
  }

  return ordered.map((lvl, idx) => ({ ...lvl, level: idx + 1 }));
}
