import { TILE_KIND } from "./constants.js";
import {
  directionsFromMask,
  getNeighbourCoords,
  oppositeDirection,
  otherDirection,
} from "./helpers.js";

/**
 * Connectivity walk from START tile to END tile.
 * Always checks live connectivity rather than comparing against a stored solution,
 * so alternate valid solutions are accepted automatically.
 *
 * @param {Array} grid Flat row-major array of tile objects
 * @param {number} gridSize Square grid dimension (e.g. 5, 6, 7)
 * @returns {{ solved: boolean, pathCells: number[], reason: string }}
 */
export function validatePipePath(grid, gridSize) {
  if (!Array.isArray(grid) || !Number.isInteger(gridSize) || gridSize <= 0) {
    return { solved: false, pathCells: [], reason: "INVALID_BOARD" };
  }

  if (grid.length !== gridSize * gridSize) {
    return { solved: false, pathCells: [], reason: "INVALID_BOARD_SIZE" };
  }

  const startIndex = grid.findIndex((tile) => tile?.kind === TILE_KIND.START);
  if (startIndex === -1) {
    return { solved: false, pathCells: [], reason: "MISSING_START" };
  }

  const startTile = grid[startIndex];
  const startDirs = directionsFromMask(startTile.mask);
  if (startDirs.length !== 1) {
    return { solved: false, pathCells: [], reason: "INVALID_START_MASK" };
  }

  const visited = new Set([startIndex]);
  const pathCells = [startIndex];

  let currentRow = Math.floor(startIndex / gridSize);
  let currentCol = startIndex % gridSize;
  let outgoingDir = startDirs[0];

  // Hard step cap prevents infinite loops even on malformed graphs
  const maxSteps = grid.length + 1;
  for (let step = 0; step < maxSteps; step++) {
    const nextCoords = getNeighbourCoords(currentRow, currentCol, outgoingDir);
    if (!nextCoords) {
      return { solved: false, pathCells, reason: "INVALID_DIRECTION" };
    }

    const { row: nextRow, col: nextCol } = nextCoords;
    if (nextRow < 0 || nextRow >= gridSize || nextCol < 0 || nextCol >= gridSize) {
      return { solved: false, pathCells, reason: "OUT_OF_BOUNDS" };
    }

    const nextIndex = nextRow * gridSize + nextCol;
    if (visited.has(nextIndex)) {
      return { solved: false, pathCells, reason: "LOOP_DETECTED" };
    }

    const nextTile = grid[nextIndex];
    if (!nextTile || nextTile.kind === TILE_KIND.EMPTY || nextTile.mask === 0) {
      return { solved: false, pathCells, reason: "HIT_EMPTY_TILE" };
    }

    const requiredIncomingDir = oppositeDirection(outgoingDir);
    if ((nextTile.mask & requiredIncomingDir) === 0) {
      return { solved: false, pathCells, reason: "MISMATCHED_OPENING" };
    }

    visited.add(nextIndex);
    pathCells.push(nextIndex);

    if (nextTile.kind === TILE_KIND.END) {
      const endDirs = directionsFromMask(nextTile.mask);
      if (endDirs.length === 1 && endDirs[0] === requiredIncomingDir) {
        return { solved: true, pathCells, reason: "CONNECTED" };
      }
      return { solved: false, pathCells, reason: "INVALID_END_MASK" };
    }

    if (nextTile.kind !== TILE_KIND.PIPE) {
      return { solved: false, pathCells, reason: "UNEXPECTED_TILE_KIND" };
    }

    const nextOutgoingDir = otherDirection(nextTile.mask, requiredIncomingDir);
    if (!nextOutgoingDir) {
      return { solved: false, pathCells, reason: "DEAD_END_TILE" };
    }

    currentRow = nextRow;
    currentCol = nextCol;
    outgoingDir = nextOutgoingDir;
  }

  return { solved: false, pathCells, reason: "STEP_LIMIT_EXCEEDED" };
}
