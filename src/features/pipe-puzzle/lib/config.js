import { mulberry32, shuffleWithRng } from "./rng.js";

export const PRACTICE_COUNT = 3;
export const TEST_COUNT = 3;

export const PIPE_DIFFICULTIES = Object.freeze(["easy", "medium", "hard"]);
export const DEFAULT_TEST_DIFFICULTY = "medium";

export const DEFAULT_PRACTICE_TIME_LIMIT_SECONDS = 30;
export const DEFAULT_TEST_TIME_LIMIT_SECONDS = 22;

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
 * Assessment / Test mode presets (3 progressive levels per difficulty).
 * Each tier offers variant templates chosen/shuffled per assessment salt so
 * identical difficulty across separate assessments never repeats the same boards.
 */
const DIFFICULTY_VARIANT_POOLS = Object.freeze({
  easy: Object.freeze([
    [
      { tier: 1, difficulty: "easy", gridSize: 5, emptyRatio: 0.48, minPathLength: 6, timeLimitSeconds: 25 },
      { tier: 1, difficulty: "easy", gridSize: 5, emptyRatio: 0.44, minPathLength: 7, timeLimitSeconds: 25 },
    ],
    [
      { tier: 2, difficulty: "easy", gridSize: 5, emptyRatio: 0.36, minPathLength: 7, timeLimitSeconds: 25 },
      { tier: 2, difficulty: "easy", gridSize: 5, emptyRatio: 0.32, minPathLength: 8, timeLimitSeconds: 25 },
    ],
    [
      { tier: 3, difficulty: "easy", gridSize: 5, emptyRatio: 0.26, minPathLength: 8, timeLimitSeconds: 25 },
      { tier: 3, difficulty: "easy", gridSize: 5, emptyRatio: 0.22, minPathLength: 9, timeLimitSeconds: 25 },
    ],
  ]),
  medium: Object.freeze([
    [
      { tier: 1, difficulty: "medium", gridSize: 5, emptyRatio: 0.22, minPathLength: 8, timeLimitSeconds: 22 },
      { tier: 1, difficulty: "medium", gridSize: 5, emptyRatio: 0.16, minPathLength: 9, timeLimitSeconds: 22 },
    ],
    [
      { tier: 2, difficulty: "medium", gridSize: 6, emptyRatio: 0.22, minPathLength: 11, timeLimitSeconds: 22 },
      { tier: 2, difficulty: "medium", gridSize: 6, emptyRatio: 0.18, minPathLength: 12, timeLimitSeconds: 22 },
    ],
    [
      { tier: 3, difficulty: "medium", gridSize: 6, emptyRatio: 0.12, minPathLength: 13, timeLimitSeconds: 22 },
      { tier: 3, difficulty: "medium", gridSize: 6, emptyRatio: 0.08, minPathLength: 14, timeLimitSeconds: 22 },
    ],
  ]),
  hard: Object.freeze([
    [
      { tier: 1, difficulty: "hard", gridSize: 6, emptyRatio: 0.14, minPathLength: 13, timeLimitSeconds: 20 },
      { tier: 1, difficulty: "hard", gridSize: 6, emptyRatio: 0.09, minPathLength: 14, timeLimitSeconds: 20 },
    ],
    [
      { tier: 2, difficulty: "hard", gridSize: 7, emptyRatio: 0.16, minPathLength: 15, timeLimitSeconds: 20 },
      { tier: 2, difficulty: "hard", gridSize: 7, emptyRatio: 0.12, minPathLength: 16, timeLimitSeconds: 20 },
    ],
    [
      { tier: 3, difficulty: "hard", gridSize: 7, emptyRatio: 0.08, minPathLength: 18, timeLimitSeconds: 20 },
      { tier: 3, difficulty: "hard", gridSize: 7, emptyRatio: 0.05, minPathLength: 19, timeLimitSeconds: 20 },
    ],
  ]),
});

export const DIFFICULTY_LEVELS = Object.freeze({
  easy: Object.freeze(DIFFICULTY_VARIANT_POOLS.easy.map((variants, idx) => ({ ...variants[0], level: idx + 1 }))),
  medium: Object.freeze(DIFFICULTY_VARIANT_POOLS.medium.map((variants, idx) => ({ ...variants[0], level: idx + 1 }))),
  hard: Object.freeze(DIFFICULTY_VARIANT_POOLS.hard.map((variants, idx) => ({ ...variants[0], level: idx + 1 }))),
});

// Backward compatibility export
export const TEST_LEVELS = DIFFICULTY_LEVELS.medium;

export const DIFFICULTY_META = Object.freeze({
  easy: {
    label: "Easy",
    questionCount: TEST_COUNT,
    gridSummary: "5×5",
    timePerQuestion: 25,
  },
  medium: {
    label: "Medium",
    questionCount: TEST_COUNT,
    gridSummary: "5×5 – 6×6",
    timePerQuestion: 22,
  },
  hard: {
    label: "Hard",
    questionCount: TEST_COUNT,
    gridSummary: "6×6 – 7×7",
    timePerQuestion: 20,
  },
});

export function getLevelsForMode(mode, difficulty = DEFAULT_TEST_DIFFICULTY, salt = 0) {
  if (mode !== "test") {
    return PRACTICE_LEVELS.slice(0, PRACTICE_COUNT);
  }

  const normalized = normalizeDifficulty(difficulty);
  const pool = DIFFICULTY_VARIANT_POOLS[normalized] || DIFFICULTY_VARIANT_POOLS.medium;

  if (!salt) {
    return pool.map((variants, idx) => ({ ...variants[0], level: idx + 1 }));
  }

  const rng = mulberry32(Number(salt) >>> 0);
  // Pick a seeded variant per level and subtly shuffle progression order among tiers when helpful
  const picked = pool.map((variants) => variants[Math.floor(rng() * variants.length)]);
  const shouldSwapFirstTwo = rng() > 0.65 && picked.length >= 2 && picked[0].gridSize === picked[1].gridSize;
  const ordered = shouldSwapFirstTwo
    ? [picked[1], picked[0], ...picked.slice(2)]
    : picked;

  return shuffleWithRng(ordered, rng).sort((a, b) => a.gridSize - b.gridSize).map((lvl, idx) => ({
    ...lvl,
    level: idx + 1,
    instruction: "Swap the tiles to connect the start and end of the pipe.",
  }));
}
