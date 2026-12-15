import { encodePlusWildcard, X2 } from "./constants.js";

export const GAME_TITLE = "Sum Merge";
export const STORAGE_VERSION = 1;
export const START_TIMER_ON_FIRST_MOVE = true;
export const RESTART_CONFIRM_MOVES_THRESHOLD = 3;
export const MERGE_ANIMATION_DURATION_MS = 200;

export const SUM_MERGE_DIFFICULTIES = Object.freeze([
  "easy",
  "medium",
  "hard",
  "expert",
]);

export const ASSESSMENT_DIFFICULTIES = Object.freeze(["easy", "medium", "hard"]);
export const DEFAULT_ASSESSMENT_LEVEL_COUNT = 3;

export const DIFFICULTY_CONFIG = Object.freeze({
  easy: Object.freeze({
    key: "easy",
    label: "Easy",
    size: 3,
    minTiles: 9,
    maxTiles: 9,
    targetTotal: 32,
    scaledTargetTotal: 64,
    wildcards: 0,
    wildcardMode: "x2",
    minDeadEndBranches: 0,
    timeLimitSeconds: 45,
  }),
  medium: Object.freeze({
    key: "medium",
    label: "Medium",
    size: 4,
    minTiles: 16,
    maxTiles: 16,
    targetTotal: 64,
    scaledTargetTotal: 128,
    wildcards: 0,
    wildcardMode: "x2",
    minDeadEndBranches: 1,
    timeLimitSeconds: 75,
  }),
  hard: Object.freeze({
    key: "hard",
    label: "Hard",
    size: 5,
    minTiles: 25,
    maxTiles: 25,
    targetTotal: 128,
    scaledTargetTotal: 256,
    wildcards: 1,
    wildcardMode: "x2",
    minDeadEndBranches: 2,
    timeLimitSeconds: 100,
  }),
  expert: Object.freeze({
    key: "expert",
    label: "Expert",
    size: 6,
    minTiles: 36,
    maxTiles: 36,
    targetTotal: 256,
    scaledTargetTotal: 512,
    wildcards: 1,
    wildcardMode: "x2",
    minDeadEndBranches: 3,
    timeLimitSeconds: 150,
  }),
});

export function normalizeDifficulty(difficulty, allowExpert = true) {
  const raw = String(difficulty || "").toLowerCase().trim();
  if (raw === "easy" || raw === "medium" || raw === "hard") return raw;
  if (allowExpert && raw === "expert") return "expert";
  return "medium";
}

/**
 * Builds a dynamically scaled full-board level configuration from difficulty & levelNumber.
 * Every level fills 100% of the N x N grid (0 empty starting slots) and scales target/traps
 * progressively with levelNumber.
 */
export function buildLevelConfig(difficulty, levelNumber = 1, seed = 1) {
  const norm = normalizeDifficulty(difficulty, true);
  const spec = DIFFICULTY_CONFIG[norm] || DIFFICULTY_CONFIG.medium;
  const lvl = Math.max(1, Number(levelNumber) || 1);
  const fullGridCount = spec.size * spec.size;

  // Dynamically scale targetTotal & dead-end trap threshold as candidate/player advances levels
  const dynamicTargetTotal =
    lvl >= 3
      ? spec.scaledTargetTotal
      : lvl === 2 && spec.size <= 4
      ? spec.scaledTargetTotal
      : spec.targetTotal;

  const dynamicWildcards =
    spec.wildcards > 0
      ? lvl >= 4 && spec.size >= 6
        ? Math.min(2, spec.wildcards + 1)
        : spec.wildcards
      : 0;

  return {
    difficulty: spec.key,
    label: spec.label,
    levelNumber: lvl,
    size: spec.size,
    targetTiles: fullGridCount,
    targetTotal: dynamicTargetTotal,
    wildcards: dynamicWildcards,
    wildcardValue: spec.wildcardMode === "plus3" ? encodePlusWildcard(3) : X2,
    minDeadEndBranches: spec.minDeadEndBranches + Math.min(2, Math.floor((lvl - 1) / 2)),
    timeLimitSeconds: spec.timeLimitSeconds,
    seed,
  };
}
