import { ALL_DIRS, DIR, PIPE_MASKS, TILE_KIND } from "./constants.js";

export const OPPOSITE_DIR = Object.freeze({
  [DIR.N]: DIR.S,
  [DIR.E]: DIR.W,
  [DIR.S]: DIR.N,
  [DIR.W]: DIR.E,
});

export const NEIGHBOUR_OFFSETS = Object.freeze({
  [DIR.N]: { dr: -1, dc: 0 },
  [DIR.E]: { dr: 0, dc: 1 },
  [DIR.S]: { dr: 1, dc: 0 },
  [DIR.W]: { dr: 0, dc: -1 },
});

export function oppositeDirection(dir) {
  return OPPOSITE_DIR[dir] || 0;
}

export function getNeighbourCoords(row, col, dir) {
  const offset = NEIGHBOUR_OFFSETS[dir];
  if (!offset) return null;
  return { row: row + offset.dr, col: col + offset.dc };
}

export function directionBetween(fromRow, fromCol, toRow, toCol) {
  const dr = toRow - fromRow;
  const dc = toCol - fromCol;
  if (dr === -1 && dc === 0) return DIR.N;
  if (dr === 0 && dc === 1) return DIR.E;
  if (dr === 1 && dc === 0) return DIR.S;
  if (dr === 0 && dc === -1) return DIR.W;
  return 0;
}

export function maskFromDirections(entryDir, exitDir) {
  if (!entryDir || !exitDir || entryDir === exitDir) return 0;
  return entryDir | exitDir;
}

export function directionsFromMask(mask) {
  return ALL_DIRS.filter((dir) => (mask & dir) !== 0);
}

export function otherDirection(mask, incomingDir) {
  const dirs = directionsFromMask(mask);
  if (dirs.length !== 2) return 0;
  if (dirs[0] === incomingDir) return dirs[1];
  if (dirs[1] === incomingDir) return dirs[0];
  return 0;
}

export function describeTileForAria(tile, row, col) {
  const prefix = `Row ${row + 1}, column ${col + 1}`;
  if (!tile || tile.kind === TILE_KIND.EMPTY) {
    return `${prefix}, empty fixed tile`;
  }
  if (tile.kind === TILE_KIND.START) {
    return `${prefix}, start pipe fixed`;
  }
  if (tile.kind === TILE_KIND.END) {
    return `${prefix}, end pipe fixed`;
  }

  switch (tile.mask) {
    case PIPE_MASKS.VERTICAL:
      return `${prefix}, straight pipe vertical`;
    case PIPE_MASKS.HORIZONTAL:
      return `${prefix}, straight pipe horizontal`;
    case PIPE_MASKS.CORNER_NE:
      return `${prefix}, corner pipe top to right`;
    case PIPE_MASKS.CORNER_ES:
      return `${prefix}, corner pipe right to bottom`;
    case PIPE_MASKS.CORNER_SW:
      return `${prefix}, corner pipe bottom to left`;
    case PIPE_MASKS.CORNER_WN:
      return `${prefix}, corner pipe left to top`;
    default:
      return `${prefix}, pipe tile`;
  }
}
