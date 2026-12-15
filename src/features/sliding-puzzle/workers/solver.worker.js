import { solvePuzzle } from "../lib/solver.js";

self.onmessage = (event) => {
  const { requestId, tiles, n, timeLimitMs } = event.data || {};
  try {
    const moves = solvePuzzle(tiles, n, { timeLimitMs: timeLimitMs ?? 6000 });
    self.postMessage({
      requestId,
      ok: Boolean(moves),
      moves,
    });
  } catch (err) {
    self.postMessage({
      requestId,
      ok: false,
      moves: null,
      error: err?.message || "Solver failed",
    });
  }
};
