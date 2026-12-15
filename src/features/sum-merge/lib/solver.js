import { isWildcard } from "./constants.js";
import {
  applyMove,
  getAllMoves,
  getMergedValue,
  getNeighbors,
  isConnected,
  isWon,
} from "./rules.js";

export function serializeBoard(board) {
  return board.join(",");
}

/**
 * Sound O(N^2) dead-end check when no wildcards remain on the board:
 * 1) Any tile whose orthogonal neighbours are ALL empty or strictly larger can never merge.
 * 2) Odd count of the global minimum value can never be completely cleared.
 */
function hasUnsolvableTile(board, size) {
  let minVal = Infinity;
  let nonEmpty = 0;
  let hasAnyWildcard = false;

  for (let i = 0; i < board.length; i++) {
    const v = board[i];
    if (v === 0) continue;
    nonEmpty += 1;
    if (isWildcard(v)) {
      hasAnyWildcard = true;
    } else if (v < minVal) {
      minVal = v;
    }
  }

  if (hasAnyWildcard || nonEmpty <= 1 || !Number.isFinite(minVal)) {
    return false;
  }

  let minCount = 0;
  for (let i = 0; i < board.length; i++) {
    const v = board[i];
    if (v === 0) continue;
    const neighbors = getNeighbors(i, size);

    if (v === minVal) {
      minCount += 1;
      let hasEqual = false;
      for (let k = 0; k < neighbors.length; k++) {
        if (board[neighbors[k]] === minVal) {
          hasEqual = true;
          break;
        }
      }
      if (!hasEqual) return true;
    } else {
      let hasMergeSupply = false;
      for (let k = 0; k < neighbors.length; k++) {
        const nv = board[neighbors[k]];
        if (nv > 0 && nv <= v) {
          hasMergeSupply = true;
          break;
        }
      }
      if (!hasMergeSupply) return true;
    }
  }

  return minCount % 2 !== 0;
}

/**
 * Memoized DFS solver with island-pruning, stranded-tile pruning, node cap, and timeout budget.
 * Returns array of [from, to] moves or null.
 */
export function findSolution(board, size, options = {}) {
  const maxNodes = options.maxNodes ?? (size <= 4 ? 35000 : 18000);
  const timeoutMs = options.timeoutMs ?? (size <= 4 ? 600 : 350);
  const startTime = Date.now();
  const failedStates = new Set();
  let nodesVisited = 0;
  let deadEndBranches = 0;

  function dfs(b, path) {
    if (nodesVisited >= maxNodes) return null;
    if (nodesVisited % 128 === 0 && Date.now() - startTime > timeoutMs) {
      return null;
    }
    nodesVisited += 1;

    if (isWon(b)) {
      return path;
    }

    const key = serializeBoard(b);
    if (failedStates.has(key)) return null;

    if (!isConnected(b, size) || hasUnsolvableTile(b, size)) {
      failedStates.add(key);
      deadEndBranches += 1;
      return null;
    }

    const moves = getAllMoves(b, size);
    if (moves.length === 0) {
      failedStates.add(key);
      deadEndBranches += 1;
      return null;
    }

    // Prioritize moves that leave a leaf empty, create an immediate chain match, or keep target connected
    moves.sort((a, c) => {
      const aNs = getNeighbors(a[1], size);
      const cNs = getNeighbors(c[1], size);
      const nvA = getMergedValue(b[a[0]], b[a[1]]);
      const nvC = getMergedValue(b[c[0]], b[c[1]]);
      const matchA = aNs.some((n) => n !== a[0] && b[n] === nvA) ? 1 : 0;
      const matchC = cNs.some((n) => n !== c[0] && b[n] === nvC) ? 1 : 0;
      if (matchA !== matchC) return matchC - matchA;

      const degA = aNs.filter((n) => b[n] !== 0).length;
      const degC = cNs.filter((n) => b[n] !== 0).length;
      if (degA !== degC) return degC - degA;

      const vA = isWildcard(b[a[0]]) || isWildcard(b[a[1]]) ? 9999 : b[a[0]];
      const vC = isWildcard(b[c[0]]) || isWildcard(b[c[1]]) ? 9999 : b[c[0]];
      return vA - vC;
    });

    for (let i = 0; i < moves.length; i++) {
      const [from, to] = moves[i];
      const next = applyMove(b, from, to);
      path.push([from, to]);
      const found = dfs(next, path);
      if (found) return found;
      path.pop();
    }

    failedStates.add(key);
    return null;
  }

  const result = dfs(board.slice(), []);
  if (options.withStats) {
    return {
      solution: result ? result.slice() : null,
      nodesVisited,
      deadEndBranches,
    };
  }
  return result ? result.slice() : null;
}

export function isSolvable(board, size, options = {}) {
  return Boolean(findSolution(board, size, options));
}

export function countSolutions(board, size, cap = 2, options = {}) {
  const maxNodes = options.maxNodes ?? 20000;
  const timeoutMs = options.timeoutMs ?? 350;
  const startTime = Date.now();
  let nodesVisited = 0;
  let foundCount = 0;

  function dfs(b) {
    if (foundCount >= cap) return;
    if (nodesVisited >= maxNodes) return;
    if (nodesVisited % 128 === 0 && Date.now() - startTime > timeoutMs) return;
    nodesVisited += 1;

    if (isWon(b)) {
      foundCount += 1;
      return;
    }
    if (!isConnected(b, size) || hasUnsolvableTile(b, size)) return;

    const moves = getAllMoves(b, size);
    for (let i = 0; i < moves.length; i++) {
      const [from, to] = moves[i];
      dfs(applyMove(b, from, to));
      if (foundCount >= cap) return;
    }
  }

  dfs(board.slice());
  return foundCount;
}

/**
 * Runs a quick naive greedy strategy (always picks first available move)
 * to check if a generated puzzle has genuine dead-end traps.
 */
export function isGreedyTrapped(board, size) {
  let cur = board.slice();
  for (let step = 0; step < cur.length; step++) {
    if (isWon(cur)) return false;
    const moves = getAllMoves(cur, size);
    if (moves.length === 0) return true;
    cur = applyMove(cur, moves[0][0], moves[0][1]);
  }
  return !isWon(cur);
}
