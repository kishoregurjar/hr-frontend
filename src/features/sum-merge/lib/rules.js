import {
  EMPTY,
  X2,
  getPlusWildcardAmount,
  isPlusWildcard,
  isWildcard,
} from "./constants.js";

export function getNeighbors(index, size) {
  const r = Math.floor(index / size);
  const c = index % size;
  const out = [];
  if (r > 0) out.push(index - size);
  if (r < size - 1) out.push(index + size);
  if (c > 0) out.push(index - 1);
  if (c < size - 1) out.push(index + 1);
  return out;
}

export function areOrthogonalAdjacent(fromIndex, toIndex, size) {
  if (fromIndex === toIndex) return false;
  const r1 = Math.floor(fromIndex / size);
  const c1 = fromIndex % size;
  const r2 = Math.floor(toIndex / size);
  const c2 = toIndex % size;
  return Math.abs(r1 - r2) + Math.abs(c1 - c2) === 1;
}

export function canMerge(a, b, { allowWildcards = true } = {}) {
  if (a === EMPTY || b === EMPTY) return false;
  if (isWildcard(a) && isWildcard(b)) return false;
  if (isWildcard(a) || isWildcard(b)) {
    return Boolean(allowWildcards);
  }
  return a === b;
}

export function getMergedValue(sourceVal, targetVal) {
  if (sourceVal === X2) return targetVal * 2;
  if (targetVal === X2) return sourceVal * 2;
  if (isPlusWildcard(sourceVal)) return targetVal + getPlusWildcardAmount(sourceVal);
  if (isPlusWildcard(targetVal)) return sourceVal + getPlusWildcardAmount(targetVal);
  return sourceVal + targetVal;
}

export function isValidMove(board, from, to, size, options = {}) {
  if (!Array.isArray(board)) return false;
  if (from === to) return false;
  if (from < 0 || to < 0 || from >= board.length || to >= board.length) return false;
  if (board[from] === EMPTY || board[to] === EMPTY) return false;
  return areOrthogonalAdjacent(from, to, size) && canMerge(board[from], board[to], options);
}

export function applyMove(board, from, to) {
  const next = board.slice();
  next[to] = getMergedValue(board[from], board[to]);
  next[from] = EMPTY;
  return next;
}

export function getTilesLeft(board) {
  let count = 0;
  for (let i = 0; i < board.length; i++) {
    if (board[i] !== EMPTY) count += 1;
  }
  return count;
}

export function isWon(board) {
  return getTilesLeft(board) === 1;
}

export function getAllMoves(board, size, options = {}) {
  const moves = [];
  for (let i = 0; i < board.length; i++) {
    if (board[i] === EMPTY) continue;
    for (const j of getNeighbors(i, size)) {
      if (canMerge(board[i], board[j], options)) {
        moves.push([i, j]);
      }
    }
  }
  return moves;
}

export function isConnected(board, size) {
  const tiles = [];
  for (let i = 0; i < board.length; i++) {
    if (board[i] !== EMPTY) tiles.push(i);
  }
  if (tiles.length <= 1) return true;

  const seen = new Set([tiles[0]]);
  const stack = [tiles[0]];
  while (stack.length > 0) {
    const cur = stack.pop();
    for (const n of getNeighbors(cur, size)) {
      if (board[n] !== EMPTY && !seen.has(n)) {
        seen.add(n);
        stack.push(n);
      }
    }
  }
  return seen.size === tiles.length;
}

export function isDeadEnd(board, size, options = {}) {
  if (isWon(board)) return false;
  if (getAllMoves(board, size, options).length === 0) return true;
  if (!isConnected(board, size)) return true;
  return false;
}
