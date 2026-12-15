function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}

/**
 * Computes standardized HireQuest metrics for Sum Merge assessments.
 * - score (0-100): 80% board completion + up to 20% speed bonus minus mild undo/restart overhead
 * - accuracy (0-100): 100 minus hint/undo/restart penalties (clamped to 60-100 when solved)
 */
export function calculateSumMergeSummary(levelResults = []) {
  const results = Array.isArray(levelResults) ? levelResults : [];
  const totalLevels = results.length;

  if (totalLevels === 0) {
    return {
      score: 0,
      accuracy: 0,
      solvedCount: 0,
      totalLevels: 0,
      totalMoves: 0,
      totalHints: 0,
      totalUndos: 0,
      totalRestarts: 0,
      totalTimeMs: 0,
      avgSolveTimeMs: 0,
    };
  }

  let solvedCount = 0;
  let totalMoves = 0;
  let totalHints = 0;
  let totalUndos = 0;
  let totalRestarts = 0;
  let totalTimeMs = 0;
  let solvedTimeMs = 0;
  let scoreSum = 0;
  let accuracySum = 0;

  for (const r of results) {
    const moves = Math.max(0, Number(r?.moves) || 0);
    const hints = Math.max(0, Number(r?.hintsUsed) || 0);
    const undos = Math.max(0, Number(r?.undosUsed) || 0);
    const restarts = Math.max(0, Number(r?.restartsUsed) || 0);
    const elapsedMs = Math.max(0, Number(r?.timeSpentMs) || 0);

    totalMoves += moves;
    totalHints += hints;
    totalUndos += undos;
    totalRestarts += restarts;
    totalTimeMs += elapsedMs;

    if (!r?.solved) continue;

    solvedCount += 1;
    solvedTimeMs += elapsedMs;

    const timeLimitMs = Math.max(1000, Number(r?.timeLimitSeconds || 75) * 1000);
    const speedRatio = clamp(1 - elapsedMs / timeLimitMs, 0, 1);
    const retryDeduction = Math.min(8, undos * 1 + restarts * 2);
    scoreSum += clamp(80 + 20 * speedRatio - retryDeduction, 72, 100);

    const accuracyPenalty = hints * 6 + undos * 3 + restarts * 4;
    accuracySum += clamp(100 - accuracyPenalty, 60, 100);
  }

  return {
    score: Math.round(scoreSum / totalLevels),
    accuracy: Math.round(accuracySum / totalLevels),
    solvedCount,
    totalLevels,
    totalMoves,
    totalHints,
    totalUndos,
    totalRestarts,
    totalTimeMs,
    avgSolveTimeMs: solvedCount > 0 ? Math.round(solvedTimeMs / solvedCount) : 0,
  };
}
