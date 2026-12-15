/**
 * Pure Sliding Puzzle (N-Puzzle) game engine — zero DOM dependencies.
 * Board is a flat n*n array where 0 represents the blank cell.
 */

export const SUPPORTED_SIZES = Object.freeze([3, 4, 5]);

/**
 * Returns solved goal array: [1, 2, ..., n*n - 1, 0].
 */
export function goal(n) {
  const size = Number(n);
  const total = size * size;
  const board = new Array(total);
  for (let i = 0; i < total - 1; i++) {
    board[i] = i + 1;
  }
  board[total - 1] = 0;
  return board;
}

/**
 * Checks if tiles array matches goal(n).
 */
export function isSolved(tiles) {
  if (!Array.isArray(tiles) || tiles.length === 0) return false;
  const len = tiles.length;
  for (let i = 0; i < len - 1; i++) {
    if (tiles[i] !== i + 1) return false;
  }
  return tiles[len - 1] === 0;
}

/**
 * Counts inversion pairs (i < j, tiles[i] > tiles[j]), ignoring blank (0).
 */
export function inversions(tiles) {
  let count = 0;
  for (let i = 0; i < tiles.length; i++) {
    const a = tiles[i];
    if (a === 0) continue;
    for (let j = i + 1; j < tiles.length; j++) {
      const b = tiles[j];
      if (b !== 0 && a > b) {
        count += 1;
      }
    }
  }
  return count;
}

/**
 * Returns 1-based blank row counted from the bottom of an n x n board.
 */
export function blankRowFromBottom(tiles, n) {
  const blankIdx = tiles.indexOf(0);
  if (blankIdx === -1) return -1;
  const rowFromTop = Math.floor(blankIdx / n);
  return n - rowFromTop;
}

/**
 * Verifies board contains an exact permutation of 0..n*n-1.
 */
export function isValidPermutation(tiles, n) {
  if (!Array.isArray(tiles) || !Number.isInteger(n) || n < 2) return false;
  const total = n * n;
  if (tiles.length !== total) return false;
  const seen = new Uint8Array(total);
  for (let i = 0; i < total; i++) {
    const v = tiles[i];
    if (!Number.isInteger(v) || v < 0 || v >= total || seen[v]) {
      return false;
    }
    seen[v] = 1;
  }
  return true;
}

/**
 * Solvability invariant for N-puzzle:
 * - Odd n: inversions must be even.
 * - Even n: (inversions + 1-based blank row from bottom) must be odd.
 */
export function isSolvable(tiles, n) {
  if (!isValidPermutation(tiles, n)) return false;
  const inv = inversions(tiles);
  if (n % 2 === 1) {
    return inv % 2 === 0;
  }
  const blankRow = blankRowFromBottom(tiles, n);
  return (inv + blankRow) % 2 === 1;
}

/**
 * Generates a guaranteed-solvable, never-already-solved board via Fisher-Yates.
 * Accepts optional RNG function (e.g. mulberry32(seed)) for deterministic puzzles.
 */
export function shuffle(n, rng = Math.random) {
  const size = Number(n);
  if (!Number.isInteger(size) || size < 2) {
    throw new Error(`Invalid grid size: ${n}`);
  }

  for (let attempt = 0; attempt < 25; attempt++) {
    const arr = goal(size);
    for (let i = arr.length - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1));
      [arr[i], arr[j]] = [arr[j], arr[i]];
    }

    if (!isSolvable(arr, size)) {
      // Swapping any two non-blank tiles flips inversion parity cleanly
      const idx1 = arr[0] !== 0 ? 0 : 1;
      const idx2 = arr[1] !== 0 && idx1 !== 1 ? 1 : 2;
      [arr[idx1], arr[idx2]] = [arr[idx2], arr[idx1]];
    }

    if (!isSolved(arr) && isSolvable(arr, size)) {
      return arr;
    }
  }

  // Deterministic non-solved fallback if RNG somehow returned identity repeatedly
  const fallback = goal(size);
  const b = fallback.length - 1;
  // Two single slides left + up
  return slide(slide(fallback, size, b - 1).tiles, size, b - 1 - size).tiles;
}

/**
 * Slides the clicked index i (and any tiles in line between i and the blank)
 * one step toward the blank in a single move.
 * Returns { tiles: nextTiles, moved: movedIndexes } or null if invalid.
 */
export function slide(tiles, n, i) {
  if (!Array.isArray(tiles) || !Number.isInteger(i) || i < 0 || i >= tiles.length) {
    return null;
  }

  const blankIdx = tiles.indexOf(0);
  if (blankIdx === -1 || i === blankIdx) {
    return null;
  }

  const clickRow = Math.floor(i / n);
  const clickCol = i % n;
  const blankRow = Math.floor(blankIdx / n);
  const blankCol = blankIdx % n;

  if (clickRow !== blankRow && clickCol !== blankCol) {
    return null;
  }

  const next = tiles.slice();
  const moved = [];

  if (clickRow === blankRow) {
    const step = clickCol < blankCol ? -1 : 1;
    // Shift tiles from blank-adjacent toward i one slot toward blank
    for (let c = blankCol; c !== clickCol; c += step) {
      const dest = blankRow * n + c;
      const src = blankRow * n + (c + step);
      next[dest] = next[src];
      moved.push(src);
    }
  } else {
    const step = clickRow < blankRow ? -1 : 1;
    for (let r = blankRow; r !== clickRow; r += step) {
      const dest = r * n + blankCol;
      const src = (r + step) * n + blankCol;
      next[dest] = next[src];
      moved.push(src);
    }
  }

  next[i] = 0;
  return { tiles: next, moved };
}

/**
 * Translates an Arrow key direction into the board index to click so the
 * tile adjacent to the blank slides in that arrow direction.
 */
export function getArrowTargetIndex(tiles, n, key) {
  const blankIdx = tiles.indexOf(0);
  if (blankIdx === -1) return null;
  const r = Math.floor(blankIdx / n);
  const c = blankIdx % n;

  switch (key) {
    case "ArrowRight":
      return c > 0 ? blankIdx - 1 : null; // Tile to the left of blank moves right
    case "ArrowLeft":
      return c < n - 1 ? blankIdx + 1 : null; // Tile to the right moves left
    case "ArrowDown":
      return r > 0 ? blankIdx - n : null; // Tile above blank moves down
    case "ArrowUp":
      return r < n - 1 ? blankIdx + n : null; // Tile below blank moves up
    default:
      return null;
  }
}
