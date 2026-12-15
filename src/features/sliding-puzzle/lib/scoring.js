function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}

/**
 * Standardized HireQuest metrics for Sliding Puzzle assessments.
 * - score (0-100): 80% board completion + up to 20% speed bonus
 * - accuracy (0-100): move efficiency + undo overhead (60-100 when solved)
 */
export function calculateSlidingPuzzleSummary(roundResults = []) {
  const results = Array.isArray(roundResults) ? roundResults : [];
  const totalRounds = results.length;

  if (totalRounds === 0) {
    return {
      score: 0,
      accuracy: 0,
      solvedCount: 0,
      totalRounds: 0,
      totalMoves: 0,
      totalUndos: 0,
      totalTimeMs: 0,
      avgSolveTimeMs: 0,
    };
  }

  let solvedCount = 0;
  let totalMoves = 0;
  let totalUndos = 0;
  let totalTimeMs = 0;
  let solvedTimeMs = 0;
  let scoreSum = 0;
  let accuracySum = 0;

  for (const r of results) {
    const moves = Math.max(0, Number(r?.moves) || 0);
    const undos = Math.max(0, Number(r?.undosUsed) || 0);
    const elapsedMs = Math.max(0, Number(r?.timeSpentMs) || 0);
    const n = Number(r?.n || 3);

    totalMoves += moves;
    totalUndos += undos;
    totalTimeMs += elapsedMs;

    if (!r?.solved) continue;

    solvedCount += 1;
    solvedTimeMs += elapsedMs;

    const timeLimitMs = Math.max(1000, Number(r?.timeLimitSeconds || 60) * 1000);
    const speedRatio = clamp(1 - elapsedMs / timeLimitMs, 0, 1);
    scoreSum += 80 + 20 * speedRatio;

    const baselineOptimalMoves = n === 3 ? 20 : n === 4 ? 50 : 95;
    const effRatio = clamp(
      baselineOptimalMoves / Math.max(baselineOptimalMoves, moves),
      0,
      1
    );
    const rawAcc = Math.round(70 + 30 * effRatio - undos * 2);
    accuracySum += clamp(rawAcc, 60, 100);
  }

  return {
    score: Math.round(scoreSum / totalRounds),
    accuracy: Math.round(accuracySum / totalRounds),
    solvedCount,
    totalRounds,
    totalMoves,
    totalUndos,
    totalTimeMs,
    avgSolveTimeMs: solvedCount > 0 ? Math.round(solvedTimeMs / solvedCount) : 0,
  };
}
