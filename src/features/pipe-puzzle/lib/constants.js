export const DIR = Object.freeze({
  N: 1,
  E: 2,
  S: 4,
  W: 8,
});

export const ALL_DIRS = Object.freeze([DIR.N, DIR.E, DIR.S, DIR.W]);

export const PIPE_MASKS = Object.freeze({
  VERTICAL: DIR.N | DIR.S, // 5
  HORIZONTAL: DIR.E | DIR.W, // 10
  CORNER_NE: DIR.N | DIR.E, // 3
  CORNER_ES: DIR.E | DIR.S, // 6
  CORNER_SW: DIR.S | DIR.W, // 12
  CORNER_WN: DIR.W | DIR.N, // 9
});

export const MOVABLE_PIPE_MASKS = Object.freeze([
  PIPE_MASKS.VERTICAL,
  PIPE_MASKS.HORIZONTAL,
  PIPE_MASKS.CORNER_NE,
  PIPE_MASKS.CORNER_ES,
  PIPE_MASKS.CORNER_SW,
  PIPE_MASKS.CORNER_WN,
]);

export const TILE_KIND = Object.freeze({
  PIPE: "pipe",
  START: "start",
  END: "end",
  EMPTY: "empty",
});
