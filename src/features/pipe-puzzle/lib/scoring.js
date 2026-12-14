function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}

/**
 * Calculates standardized HireQuest metrics for Pipe Puzzle sessions.
 * - score (0-100): 80% completion weight + 20% speed bonus per solved board
 * - accuracy (0-100): 70% completion weight + 30% swap efficiency per solved board
 */
export function calculatePipePuzzleSummary(questionResults = []) {
  const results = Array.isArray(questionResults) ? questionResults : [];
  const totalQuestions = results.length;

  if (totalQuestions === 0) {
    return {
      score: 0,
      accuracy: 0,
      solvedCount: 0,
      totalQuestions: 0,
      totalMoves: 0,
      totalTimeMs: 0,
      avgSolveTimeMs: 0,
    };
  }

  let solvedCount = 0;
  let totalMoves = 0;
  let totalTimeMs = 0;
  let solvedTimeMs = 0;
  let scoreSum = 0;
  let accuracySum = 0;

  for (const r of results) {
    const moves = Math.max(0, Number(r?.moves) || 0);
    const timeSpentMs = Math.max(0, Number(r?.timeSpentMs) || 0);
    totalMoves += moves;
    totalTimeMs += timeSpentMs;

    if (!r?.solved) {
      continue;
    }

    solvedCount += 1;
    solvedTimeMs += timeSpentMs;

    const timeLimitMs = Math.max(1000, Number(r?.timeLimitSeconds || 20) * 1000);
    const speedRatio = clamp(1 - timeSpentMs / timeLimitMs, 0, 1);
    const questionScore = 80 + 20 * speedRatio;
    scoreSum += questionScore;

    const baselineOptimal = Math.max(1, Number(r?.optimalMoves) || 2);
    const moveEfficiency = clamp(
      baselineOptimal / Math.max(baselineOptimal, moves || baselineOptimal),
      0,
      1
    );
    const questionAccuracy = 70 + 30 * moveEfficiency;
    accuracySum += questionAccuracy;
  }

  return {
    score: Math.round(scoreSum / totalQuestions),
    accuracy: Math.round(accuracySum / totalQuestions),
    solvedCount,
    totalQuestions,
    totalMoves,
    totalTimeMs,
    avgSolveTimeMs: solvedCount > 0 ? Math.round(solvedTimeMs / solvedCount) : 0,
  };
}
