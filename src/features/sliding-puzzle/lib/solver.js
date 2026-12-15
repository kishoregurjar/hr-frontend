/**
 * Weighted IDA* Solver for Sliding Puzzle (3x3 optimal, 4x4 weighted).
 * Computes Manhattan distance incrementally without scanning the whole board per node.
 */

import { isSolved, isSolvable } from "./engine.js";

const SOLVER_TIME_LIMIT_MS = 6000;
const TIME_CHECK_MASK = 4095; // Check clock every 4096 nodes

function buildGoalTables(n) {
  const total = n * n;
  const goalRow = new Int8Array(total);
  const goalCol = new Int8Array(total);
  for (let v = 1; v < total; v++) {
    goalRow[v] = Math.floor((v - 1) / n);
    goalCol[v] = (v - 1) % n;
  }
  return { goalRow, goalCol };
}

function manhattanAt(val, pos, n, goalRow, goalCol) {
  if (val === 0) return 0;
  const r = Math.floor(pos / n);
  const c = pos % n;
  return Math.abs(r - goalRow[val]) + Math.abs(c - goalCol[val]);
}

function initialManhattan(tiles, n, goalRow, goalCol) {
  let h = 0;
  for (let i = 0; i < tiles.length; i++) {
    h += manhattanAt(tiles[i], i, n, goalRow, goalCol);
  }
  return h;
}

function runIdaStar(tiles, n, weight, timeLimitMs) {
  const { goalRow, goalCol } = buildGoalTables(n);
  const board = tiles.slice();
  let blankIdx = board.indexOf(0);
  const initialH = initialManhattan(board, n, goalRow, goalCol);

  const startTime = Date.now();
  let nodes = 0;
  let timedOut = false;
  let bound = weight * initialH;
  const path = [];

  // Move deltas: Up(-n), Down(+n), Left(-1), Right(+1)
  function dfs(g, h, prevBlankIdx) {
    if ((nodes++ & TIME_CHECK_MASK) === 0 && Date.now() - startTime > timeLimitMs) {
      timedOut = true;
      return Infinity;
    }

    const f = g + weight * h;
    if (f > bound) return f;
    if (h === 0) return -1; // Solved!

    let minNextBound = Infinity;
    const br = Math.floor(blankIdx / n);
    const bc = blankIdx % n;

    const candidates = [];
    if (br > 0) candidates.push(blankIdx - n);
    if (br < n - 1) candidates.push(blankIdx + n);
    if (bc > 0) candidates.push(blankIdx - 1);
    if (bc < n - 1) candidates.push(blankIdx + 1);

    for (let k = 0; k < candidates.length; k++) {
      const nextIdx = candidates[k];
      // Skip the move that immediately undoes the previous move
      if (nextIdx === prevBlankIdx) continue;

      const tileVal = board[nextIdx];
      const nextH =
        h -
        manhattanAt(tileVal, nextIdx, n, goalRow, goalCol) +
        manhattanAt(tileVal, blankIdx, n, goalRow, goalCol);

      // Apply single-step swap in-place for zero allocations
      const oldBlank = blankIdx;
      board[oldBlank] = tileVal;
      board[nextIdx] = 0;
      blankIdx = nextIdx;
      path.push(nextIdx);

      const res = dfs(g + 1, nextH, oldBlank);
      if (res === -1) return -1;
      if (res < minNextBound) minNextBound = res;

      // Backtrack
      path.pop();
      board[nextIdx] = tileVal;
      board[oldBlank] = 0;
      blankIdx = oldBlank;

      if (timedOut) return Infinity;
    }

    return minNextBound;
  }

  while (!timedOut) {
    const res = dfs(0, initialH, -1);
    if (res === -1) {
      return { solved: true, moves: path.slice(), timedOut: false };
    }
    if (res === Infinity || timedOut) {
      return { solved: false, moves: null, timedOut: true };
    }
    bound = res;
  }

  return { solved: false, moves: null, timedOut: true };
}

/**
 * Solves 3x3 (weight=1 optimal) and 4x4 (weight=2, fallback weight=4 on timeout).
 * Returns array of tile indexes to click in sequence, or null if unsupported/timed out.
 */
export function solvePuzzle(tiles, n, options = {}) {
  if (!Array.isArray(tiles) || n > 4 || !isSolvable(tiles, n)) {
    return null;
  }
  if (isSolved(tiles)) {
    return [];
  }

  const timeLimitMs = Number(options.timeLimitMs || SOLVER_TIME_LIMIT_MS);
  if (n === 3) {
    const res = runIdaStar(tiles, 3, 1, timeLimitMs);
    return res.solved ? res.moves : null;
  }

  // 4x4: try weight=2 first; if it hits timeout, retry with weight=4 within remaining budget
  const firstBudget = Math.min(3500, Math.floor(timeLimitMs * 0.6));
  const res2 = runIdaStar(tiles, 4, 2, firstBudget);
  if (res2.solved) return res2.moves;

  const secondBudget = Math.max(1500, timeLimitMs - firstBudget);
  const res4 = runIdaStar(tiles, 4, 4, secondBudget);
  return res4.solved ? res4.moves : null;
}
