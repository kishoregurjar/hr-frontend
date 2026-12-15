import {
  EMPTY,
  X2,
  getPlusWildcardAmount,
  isPlusWildcard,
} from "./constants.js";
import { mulberry32 } from "./rng.js";
import { getNeighbors } from "./rules.js";
import { findSolution, isGreedyTrapped } from "./solver.js";

function generateAttempt(config, rng) {
  const size = Number(config.size || 3);
  const totalCells = size * size;
  const targetTiles = Math.min(totalCells, Math.max(2, Number(config.targetTiles || totalCells)));
  const targetTotal = Number(config.targetTotal || 32);
  const wildcardQuota = Math.max(0, Number(config.wildcards || 0));
  const wildcardVal = config.wildcardValue ?? X2;

  const board = new Array(totalCells).fill(EMPTY);
  const startCell = Math.floor(rng() * totalCells);
  board[startCell] = targetTotal;

  const reverseSteps = [];
  let currentTiles = 1;
  let wildcardsPlaced = 0;

  while (currentTiles < targetTiles) {
    // Gather all splittable even tiles touching at least one empty cell
    const topTier = [];
    const midTier = [];
    const lowTier = [];
    let highestSplittable = 0;

    for (let i = 0; i < totalCells; i++) {
      const v = board[i];
      if (v < 2 || v % 2 !== 0) continue;
      let hasEmpty = false;
      for (const n of getNeighbors(i, size)) {
        if (board[n] === EMPTY) {
          hasEmpty = true;
          break;
        }
      }
      if (hasEmpty && v > highestSplittable) {
        highestSplittable = v;
      }
    }

    if (highestSplittable === 0) {
      return null;
    }

    for (let i = 0; i < totalCells; i++) {
      const v = board[i];
      if (v < 2 || v % 2 !== 0) continue;

      for (const n of getNeighbors(i, size)) {
        if (board[n] !== EMPTY) continue;
        // Strongly favour splitting the largest values first so boards stay balanced (2/4/8/16)
        // without leaving one huge tile and a swarm of 1s
        if (v >= Math.max(4, highestSplittable * 0.5)) {
          topTier.push([i, n]);
        } else if (v >= 4) {
          midTier.push([i, n]);
        } else {
          lowTier.push([i, n]);
        }
      }
    }

    const candidates =
      topTier.length > 0 ? topTier : midTier.length > 0 ? midTier : lowTier;
    if (candidates.length === 0) {
      return null;
    }

    const [cellIdx, neighborIdx] = candidates[Math.floor(rng() * candidates.length)];
    const val = board[cellIdx];
    const remainingSplits = targetTiles - currentTiles;
    const wildcardsLeft = wildcardQuota - wildcardsPlaced;

    const shouldPlaceWildcard =
      wildcardsLeft > 0 &&
      val >= 4 &&
      (remainingSplits <= wildcardsLeft || rng() < 0.25);

    if (shouldPlaceWildcard) {
      if (isPlusWildcard(wildcardVal)) {
        const amt = getPlusWildcardAmount(wildcardVal);
        if (val > amt + 1) {
          board[cellIdx] = val - amt;
          board[neighborIdx] = wildcardVal;
          wildcardsPlaced += 1;
          currentTiles += 1;
          reverseSteps.push([neighborIdx, cellIdx]);
          continue;
        }
      } else {
        board[cellIdx] = val / 2;
        board[neighborIdx] = X2;
        wildcardsPlaced += 1;
        currentTiles += 1;
        reverseSteps.push([neighborIdx, cellIdx]);
        continue;
      }
    }

    board[cellIdx] = val / 2;
    board[neighborIdx] = val / 2;
    currentTiles += 1;
    reverseSteps.push([neighborIdx, cellIdx]);
  }

  return {
    board,
    solution: reverseSteps.reverse(),
    tilesCount: currentTiles,
    wildcardsPlaced,
  };
}

/**
 * Generates a guaranteed-solvable, 100%-filled Sum Merge puzzle via balanced reverse-merging.
 * Always produces full N x N starting tiles with zero empty boxes.
 */
export function generateSumMergePuzzle(config, seed = Date.now()) {
  const size = Number(config?.size || 3);
  const fullGridCount = size * size;
  const targetTotal = Number(config?.targetTotal || 32);
  const minBranches = Number(config?.minDeadEndBranches || 0);
  const maxRetries = 100;

  let bestCandidate = null;

  for (let attempt = 0; attempt < maxRetries; attempt++) {
    const rng = mulberry32((Number(seed) >>> 0) + attempt * 1013);
    const candidate = generateAttempt(
      { ...config, targetTiles: fullGridCount },
      rng
    );
    if (!candidate || candidate.tilesCount !== fullGridCount) continue;

    if (!bestCandidate) {
      bestCandidate = candidate;
    }

    if (size <= 4) {
      const stats = findSolution(candidate.board, size, {
        maxNodes: 8000,
        timeoutMs: 80,
        withStats: true,
      });
      if (!stats?.solution) continue;

      bestCandidate = candidate;
      if (minBranches === 0) {
        break;
      }
      if (isGreedyTrapped(candidate.board, size) || stats.deadEndBranches >= minBranches) {
        break;
      }
    } else {
      if (isGreedyTrapped(candidate.board, size)) {
        bestCandidate = candidate;
        break;
      }
    }
  }

  // Extended retry safety net to guarantee 100% full board
  if (!bestCandidate) {
    for (let attempt = maxRetries; attempt < maxRetries + 200; attempt++) {
      const rng = mulberry32((Number(seed) >>> 0) + attempt * 1597);
      const candidate = generateAttempt(
        { ...config, targetTiles: fullGridCount },
        rng
      );
      if (candidate && candidate.tilesCount === fullGridCount) {
        bestCandidate = candidate;
        break;
      }
    }
  }

  return {
    size,
    targetTotal,
    board: bestCandidate.board,
    solution: bestCandidate.solution,
    tilesCount: bestCandidate.tilesCount,
    wildcardsPlaced: bestCandidate.wildcardsPlaced,
    seed: Number(seed) >>> 0,
  };
}
