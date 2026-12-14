import { ALL_DIRS, DIR, MOVABLE_PIPE_MASKS, TILE_KIND } from "./constants.js";
import { directionBetween, maskFromDirections } from "./helpers.js";
import { mulberry32, shuffleWithRng } from "./rng.js";
import { validatePipePath } from "./validate.js";

function pickEndpoints(gridSize, rng) {
  const variants = [
    // Top-right opening W -> Bottom-left opening E (MindmetriQ signature layout)
    {
      startRow: 0,
      startCol: gridSize - 1,
      startMask: DIR.W,
      endRow: gridSize - 1,
      endCol: 0,
      endMask: DIR.E,
    },
    // Bottom-left opening E -> Top-right opening W
    {
      startRow: gridSize - 1,
      startCol: 0,
      startMask: DIR.E,
      endRow: 0,
      endCol: gridSize - 1,
      endMask: DIR.W,
    },
    // Top-left opening E -> Bottom-right opening W
    {
      startRow: 0,
      startCol: 0,
      startMask: DIR.E,
      endRow: gridSize - 1,
      endCol: gridSize - 1,
      endMask: DIR.W,
    },
    // Top-left opening S -> Bottom-right opening N
    {
      startRow: 0,
      startCol: 0,
      startMask: DIR.S,
      endRow: gridSize - 1,
      endCol: gridSize - 1,
      endMask: DIR.N,
    },
  ];

  const choice = variants[Math.floor(rng() * variants.length)];
  return {
    ...choice,
    startIndex: choice.startRow * gridSize + choice.startCol,
    endIndex: choice.endRow * gridSize + choice.endCol,
  };
}

function stepFromMask(row, col, mask) {
  if (mask === DIR.N) return { row: row - 1, col };
  if (mask === DIR.E) return { row, col: col + 1 };
  if (mask === DIR.S) return { row: row + 1, col };
  if (mask === DIR.W) return { row, col: col - 1 };
  return null;
}

/**
 * Randomized DFS self-avoiding path finder respecting fixed START/END openings.
 */
function findRandomPath(gridSize, endpoints, minPathLength, rng) {
  const { startIndex, endIndex, startRow, startCol, startMask, endRow, endCol, endMask } = endpoints;

  const firstStep = stepFromMask(startRow, startCol, startMask);
  const preEndStep = stepFromMask(endRow, endCol, endMask);
  if (!firstStep || !preEndStep) return null;

  const firstIndex = firstStep.row * gridSize + firstStep.col;
  const preEndIndex = preEndStep.row * gridSize + preEndStep.col;

  const visited = new Set([startIndex, firstIndex]);
  const path = [startIndex, firstIndex];
  let nodesVisited = 0;
  const MAX_SEARCH_NODES = 6000;

  function dfs(index) {
    if (nodesVisited++ > MAX_SEARCH_NODES) return false;

    if (index === preEndIndex) {
      if (path.length + 1 >= minPathLength) {
        path.push(endIndex);
        return true;
      }
      return false;
    }

    const row = Math.floor(index / gridSize);
    const col = index % gridSize;
    const dirs = shuffleWithRng(ALL_DIRS, rng);

    for (const dir of dirs) {
      const next = stepFromMask(row, col, dir);
      if (!next) continue;
      if (next.row < 0 || next.row >= gridSize || next.col < 0 || next.col >= gridSize) continue;

      const nextIndex = next.row * gridSize + next.col;
      if (nextIndex === endIndex || visited.has(nextIndex)) continue;

      // Avoid dead-ending into preEndIndex too early
      if (nextIndex === preEndIndex && path.length + 2 < minPathLength) {
        continue;
      }

      visited.add(nextIndex);
      path.push(nextIndex);

      if (dfs(nextIndex)) return true;

      path.pop();
      visited.delete(nextIndex);
    }

    return false;
  }

  if (dfs(firstIndex)) {
    return path;
  }

  return null;
}

/**
 * Deterministic Manhattan fallback path in case random DFS hits node limit on high minPathLength.
 */
function buildFallbackPath(gridSize, endpoints) {
  const { startIndex, endIndex, startRow, startCol, startMask, endRow, endCol, endMask } = endpoints;
  const firstStep = stepFromMask(startRow, startCol, startMask);
  const preEndStep = stepFromMask(endRow, endCol, endMask);

  const path = [startIndex];
  let r = firstStep.row;
  let c = firstStep.col;
  path.push(r * gridSize + c);

  while (c !== preEndStep.col) {
    c += c < preEndStep.col ? 1 : -1;
    const idx = r * gridSize + c;
    if (idx !== endIndex && !path.includes(idx)) path.push(idx);
  }
  while (r !== preEndStep.row) {
    r += r < preEndStep.row ? 1 : -1;
    const idx = r * gridSize + c;
    if (idx !== endIndex && !path.includes(idx)) path.push(idx);
  }

  path.push(endIndex);
  return path;
}

/**
 * Generates a guaranteed-solvable, scrambled Pipe Puzzle from levelConfig + seed.
 */
export function generatePipePuzzle(levelConfig, seed = Date.now()) {
  const gridSize = Number(levelConfig?.gridSize || 5);
  const emptyRatio = Number(levelConfig?.emptyRatio ?? 0.15);
  const minPathLength = Math.min(
    gridSize * gridSize - 2,
    Math.max(4, Number(levelConfig?.minPathLength || 7))
  );

  const rng = mulberry32(seed);
  const endpoints = pickEndpoints(gridSize, rng);

  let path = null;
  for (let attempt = 0; attempt < 8 && !path; attempt++) {
    path = findRandomPath(gridSize, endpoints, minPathLength, rng);
  }
  if (!path) {
    path = buildFallbackPath(gridSize, endpoints);
  }

  const totalCells = gridSize * gridSize;
  const solvedGrid = new Array(totalCells).fill(null);

  // Place START and END fixed tiles
  solvedGrid[endpoints.startIndex] = {
    id: `tile-${seed}-start`,
    mask: endpoints.startMask,
    kind: TILE_KIND.START,
    fixed: true,
  };
  solvedGrid[endpoints.endIndex] = {
    id: `tile-${seed}-end`,
    mask: endpoints.endMask,
    kind: TILE_KIND.END,
    fixed: true,
  };

  // Assign exact masks along the generated path
  const pathTileIndices = new Set();
  for (let i = 1; i < path.length - 1; i++) {
    const prevIdx = path[i - 1];
    const currIdx = path[i];
    const nextIdx = path[i + 1];

    const prevR = Math.floor(prevIdx / gridSize);
    const prevC = prevIdx % gridSize;
    const currR = Math.floor(currIdx / gridSize);
    const currC = currIdx % gridSize;
    const nextR = Math.floor(nextIdx / gridSize);
    const nextC = nextIdx % gridSize;

    const entryDir = directionBetween(currR, currC, prevR, prevC);
    const exitDir = directionBetween(currR, currC, nextR, nextC);
    const mask = maskFromDirections(entryDir, exitDir);

    solvedGrid[currIdx] = {
      id: `tile-${seed}-p-${currIdx}`,
      mask,
      kind: TILE_KIND.PIPE,
      fixed: false,
    };
    pathTileIndices.add(currIdx);
  }

  // Fill remaining non-path cells with EMPTY tiles (according to emptyRatio) & random pipe distractors
  const remainingIndices = [];
  for (let idx = 0; idx < totalCells; idx++) {
    if (!solvedGrid[idx]) remainingIndices.push(idx);
  }

  const shuffledRemaining = shuffleWithRng(remainingIndices, rng);
  const targetEmptyCount = Math.min(
    shuffledRemaining.length,
    Math.round(shuffledRemaining.length * emptyRatio)
  );

  for (let i = 0; i < shuffledRemaining.length; i++) {
    const idx = shuffledRemaining[i];
    if (i < targetEmptyCount) {
      solvedGrid[idx] = {
        id: `tile-${seed}-e-${idx}`,
        mask: 0,
        kind: TILE_KIND.EMPTY,
        fixed: true,
      };
    } else {
      const randomMask =
        MOVABLE_PIPE_MASKS[Math.floor(rng() * MOVABLE_PIPE_MASKS.length)];
      solvedGrid[idx] = {
        id: `tile-${seed}-d-${idx}`,
        mask: randomMask,
        kind: TILE_KIND.PIPE,
        fixed: false,
      };
    }
  }

  // Scramble ONLY movable pipe tiles until >= ~60% of path tiles are displaced and board is NOT solved
  const movableIndices = [];
  for (let idx = 0; idx < totalCells; idx++) {
    if (!solvedGrid[idx].fixed) movableIndices.push(idx);
  }

  let grid = [...solvedGrid];
  const minDisplacedPathTiles = Math.max(2, Math.ceil(pathTileIndices.size * 0.6));

  for (let scrambleAttempt = 0; scrambleAttempt < 24; scrambleAttempt++) {
    const shuffledMovableValues = shuffleWithRng(
      movableIndices.map((idx) => solvedGrid[idx]),
      rng
    );

    const candidateGrid = [...solvedGrid];
    for (let i = 0; i < movableIndices.length; i++) {
      candidateGrid[movableIndices[i]] = shuffledMovableValues[i];
    }

    let displacedPathCount = 0;
    for (const pIdx of pathTileIndices) {
      if (candidateGrid[pIdx].id !== solvedGrid[pIdx].id) {
        displacedPathCount++;
      }
    }

    const validation = validatePipePath(candidateGrid, gridSize);
    if (!validation.solved && displacedPathCount >= minDisplacedPathTiles) {
      grid = candidateGrid;
      break;
    }

    // Fallback: ensure at least two path tiles differ & board isn't solved
    if (!validation.solved && displacedPathCount >= 2) {
      grid = candidateGrid;
    }
  }

  // Final safeguard: if still solved (edge case with identical-mask path), swap a path tile with a different-mask movable tile
  if (validatePipePath(grid, gridSize).solved) {
    const pathArr = Array.from(pathTileIndices);
    for (const pIdx of pathArr) {
      const swapIdx = movableIndices.find(
        (mIdx) => mIdx !== pIdx && grid[mIdx].mask !== grid[pIdx].mask
      );
      if (swapIdx !== undefined) {
        const next = [...grid];
        [next[pIdx], next[swapIdx]] = [next[swapIdx], next[pIdx]];
        if (!validatePipePath(next, gridSize).solved) {
          grid = next;
          break;
        }
      }
    }
  }

  // Count displaced path tiles on the final starting board to estimate optimal swaps
  let finalDisplacedPathCount = 0;
  for (const pIdx of pathTileIndices) {
    if (grid[pIdx]?.id !== solvedGrid[pIdx]?.id) {
      finalDisplacedPathCount += 1;
    }
  }
  const optimalMoves = Math.max(1, Math.ceil(finalDisplacedPathCount / 2));

  return {
    grid,
    solvedGrid,
    gridSize,
    startIndex: endpoints.startIndex,
    endIndex: endpoints.endIndex,
    pathLength: pathTileIndices.size,
    optimalMoves,
    seed,
  };
}
