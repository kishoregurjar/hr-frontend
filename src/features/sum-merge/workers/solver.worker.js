import { findSolution } from "../lib/solver.js";

self.onmessage = (event) => {
  const { requestId, board, size, maxNodes, timeoutMs } = event.data || {};
  try {
    const solution = findSolution(board, size, {
      maxNodes: maxNodes ?? 35000,
      timeoutMs: timeoutMs ?? 900,
    });
    self.postMessage({
      requestId,
      ok: true,
      solution,
      solvable: Boolean(solution),
    });
  } catch (err) {
    self.postMessage({
      requestId,
      ok: false,
      error: err?.message || "Solver failed",
    });
  }
};
