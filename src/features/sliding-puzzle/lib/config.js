export const GAME_TITLE = "Sliding Puzzle";

export const DIFFICULTY_PRESETS = Object.freeze({
  easy: Object.freeze({
    key: "easy",
    label: "3×3",
    title: "Easy",
    n: 3,
    assessmentRounds: 3,
    timeLimitSeconds: 45,
  }),
  medium: Object.freeze({
    key: "medium",
    label: "4×4",
    title: "Medium",
    n: 4,
    assessmentRounds: 2,
    timeLimitSeconds: 105,
  }),
  hard: Object.freeze({
    key: "hard",
    label: "5×5",
    title: "Hard",
    n: 5,
    assessmentRounds: 1,
    timeLimitSeconds: 240,
  }),
});

export function difficultyToSize(difficulty) {
  const key = String(difficulty || "easy").toLowerCase().trim();
  if (key === "hard" || key === "5") return 5;
  if (key === "medium" || key === "4") return 4;
  return 3;
}

export function sizeToDifficultyPreset(n) {
  if (Number(n) === 5) return DIFFICULTY_PRESETS.hard;
  if (Number(n) === 4) return DIFFICULTY_PRESETS.medium;
  return DIFFICULTY_PRESETS.easy;
}
