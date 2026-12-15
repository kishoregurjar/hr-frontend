import test from "node:test";
import assert from "node:assert/strict";

import {
  SUPPORTED_SIZES,
  goal,
  isSolved,
  inversions,
  isValidPermutation,
  isSolvable,
  shuffle,
  slide,
  getArrowTargetIndex,
} from "../src/features/sliding-puzzle/lib/engine.js";
import { mulberry32 } from "../src/features/sliding-puzzle/lib/rng.js";
import { solvePuzzle } from "../src/features/sliding-puzzle/lib/solver.js";
import {
  saveGameState,
  loadGameState,
  validateSavedGame,
  getBestMoves,
  updateBestMoves,
} from "../src/features/sliding-puzzle/lib/storage.js";
import {
  createInitialBoardState,
  slidingPuzzleReducer,
} from "../src/features/sliding-puzzle/lib/reducer.js";
import { calculateSlidingPuzzleSummary } from "../src/features/sliding-puzzle/lib/scoring.js";

test("goal and isSolved identify goal boards accurately across 3x3, 4x4, 5x5", () => {
  assert.deepEqual(SUPPORTED_SIZES, [3, 4, 5]);
  assert.deepEqual(goal(3), [1, 2, 3, 4, 5, 6, 7, 8, 0]);
  assert.equal(isSolved(goal(3)), true);
  assert.equal(isSolved(goal(4)), true);
  assert.equal(isSolved(goal(5)), true);
  assert.equal(isSolved([1, 2, 3, 4, 5, 6, 7, 0, 8]), false);
});

test("(a) 10,000 random shuffles per size (3x3, 4x4, 5x5) are all solvable and never already solved", () => {
  for (const n of SUPPORTED_SIZES) {
    const rng = mulberry32(1000 + n);
    for (let i = 0; i < 10000; i += 1) {
      const board = shuffle(n, rng);
      assert.equal(board.length, n * n, `Board length mismatch for n=${n}`);
      assert.equal(isValidPermutation(board, n), true, `Invalid permutation for n=${n} at #${i}`);
      assert.equal(isSolvable(board, n), true, `Unsolvable shuffle for n=${n} at #${i}`);
      assert.equal(isSolved(board), false, `Already-solved shuffle for n=${n} at #${i}`);
    }
  }
});

test("seeded shuffle with mulberry32 is deterministic", () => {
  const a = shuffle(4, mulberry32(424242));
  const b = shuffle(4, mulberry32(424242));
  assert.deepEqual(a, b);
});

test("(b) slide() on invalid indexes returns null", () => {
  const board = [1, 2, 3, 4, 0, 6, 7, 5, 8]; // blank at index 4 (row 1, col 1)
  // Clicking the blank itself
  assert.equal(slide(board, 3, 4), null);
  // Clicking diagonal corners (not same row or col)
  assert.equal(slide(board, 3, 0), null);
  assert.equal(slide(board, 3, 2), null);
  assert.equal(slide(board, 3, 6), null);
  assert.equal(slide(board, 3, 8), null);
  // Out-of-bounds indexes
  assert.equal(slide(board, 3, -1), null);
  assert.equal(slide(board, 3, 9), null);
  assert.equal(slide(board, 3, 1.5), null);
});

test("(c) multi-tile slide() shifts full line toward blank in row and column", () => {
  // 4x4 row multi-tile slide: blank at (1, 0) = idx 4, click (1, 3) = idx 7
  const rowBoard = [
    1, 2, 3, 4,
    0, 5, 6, 7,
    8, 9, 10, 11,
    12, 13, 14, 15,
  ];
  const rowRes = slide(rowBoard, 4, 7);
  assert.ok(rowRes);
  assert.deepEqual(rowRes.tiles, [
    1, 2, 3, 4,
    5, 6, 7, 0,
    8, 9, 10, 11,
    12, 13, 14, 15,
  ]);
  assert.deepEqual(rowRes.moved, [5, 6, 7]);

  // 4x4 column multi-tile slide: blank at (0, 2) = idx 2, click (3, 2) = idx 14
  const colBoard = [
    1, 2, 0, 3,
    4, 5, 6, 7,
    8, 9, 10, 11,
    12, 13, 14, 15,
  ];
  const colRes = slide(colBoard, 4, 14);
  assert.ok(colRes);
  assert.deepEqual(colRes.tiles, [
    1, 2, 6, 3,
    4, 5, 10, 7,
    8, 9, 14, 11,
    12, 13, 0, 15,
  ]);
  assert.deepEqual(colRes.moved, [6, 10, 14]);
});

test("(d) IDA* solver output solves 100 random 3x3 boards and returns null on 5x5", () => {
  const rng = mulberry32(998877);
  for (let i = 0; i < 100; i += 1) {
    const start = shuffle(3, rng);
    const path = solvePuzzle(start, 3);
    assert.ok(Array.isArray(path) && path.length > 0, `Solver failed on 3x3 board #${i}`);

    let cur = start.slice();
    for (const clickIdx of path) {
      const res = slide(cur, 3, clickIdx);
      assert.ok(res, `Solver emitted illegal move ${clickIdx} on board #${i}`);
      cur = res.tiles;
    }
    assert.equal(isSolved(cur), true, `Board #${i} not solved after replaying solver moves`);
  }

  // Solver is explicitly disabled for 5x5
  const fiveByFive = shuffle(5, mulberry32(555));
  assert.equal(solvePuzzle(fiveByFive, 5), null);
});

test("(e) solvability rule detects known unsolvable boards accurately", () => {
  // Classic 15-puzzle with 14 and 15 swapped
  const unsolvable15 = [
    1, 2, 3, 4,
    5, 6, 7, 8,
    9, 10, 11, 12,
    13, 15, 14, 0,
  ];
  assert.equal(inversions(unsolvable15), 1);
  assert.equal(isSolvable(unsolvable15, 4), false);

  // Classic 8-puzzle with 7 and 8 swapped
  const unsolvable8 = [1, 2, 3, 4, 5, 6, 8, 7, 0];
  assert.equal(inversions(unsolvable8), 1);
  assert.equal(isSolvable(unsolvable8, 3), false);

  // Solvable 4x4 with blank moved one row up from bottom (odd inversions + even blankRowFromBottom = odd)
  const solvable15 = [
    1, 2, 3, 4,
    5, 6, 7, 8,
    9, 10, 11, 0,
    13, 14, 15, 12,
  ];
  assert.equal(isSolvable(solvable15, 4), true);
});

test("(f) storage validation, undo move accounting, arrow keys & scoring work safely", () => {
  // Corrupted / unsolvable / bad dimension save validation
  assert.equal(validateSavedGame(null), null);
  assert.equal(validateSavedGame({ n: 6, tiles: goal(3), moves: 0, elapsed: 0 }), null);
  assert.equal(validateSavedGame({ n: 3, tiles: [1, 2, 3, 4, 5, 6, 8, 7, 0], moves: 1, elapsed: 1000 }), null);
  assert.equal(validateSavedGame({ n: 3, tiles: [1, 1, 3, 4, 5, 6, 7, 8, 0], moves: 1, elapsed: 1000 }), null);

  // In-memory storage roundtrip (Node has no window.localStorage)
  const validBoard = shuffle(3, mulberry32(12345));
  assert.equal(saveGameState({ n: 3, tiles: validBoard, moves: 7, elapsed: 4200 }), true);
  const loaded = loadGameState();
  assert.equal(loaded.ok, true);
  assert.deepEqual(loaded.state, { n: 3, tiles: validBoard, moves: 7, elapsed: 4200 });

  // Best moves only lowers when beaten
  updateBestMoves(3, 15);
  assert.equal(getBestMoves(3), 15);
  updateBestMoves(3, 20);
  assert.equal(getBestMoves(3), 15);
  updateBestMoves(3, 11);
  assert.equal(getBestMoves(3), 11);

  // Arrow key helper on 3x3 solved board (blank at bottom-right idx 8)
  assert.equal(getArrowTargetIndex(goal(3), 3, "ArrowRight"), 7); // tile left of blank moves right
  assert.equal(getArrowTargetIndex(goal(3), 3, "ArrowDown"), 5); // tile above blank moves down
  assert.equal(getArrowTargetIndex(goal(3), 3, "ArrowLeft"), null);

  // Reducer undo increments moves counter
  let state = createInitialBoardState({ n: 3, isAssessment: false, salt: 777 });
  const blankIdx = state.tiles.indexOf(0);
  const blankR = Math.floor(blankIdx / 3);
  const movableIdx = blankR > 0 ? blankIdx - 3 : blankIdx + 3;
  state = slidingPuzzleReducer(state, { type: "SLIDE", index: movableIdx, elapsedMs: 500 });
  assert.equal(state.moves, 1);
  assert.equal(state.history.length, 1);
  state = slidingPuzzleReducer(state, { type: "UNDO" });
  assert.equal(state.moves, 2);
  assert.equal(state.history.length, 0);

  // Assessment scoring sanity (matching exact reducer assessmentResults fields)
  const summary = calculateSlidingPuzzleSummary([
    { solved: true, moves: 14, undosUsed: 0, timeSpentMs: 12000, timeLimitSeconds: 45, n: 3 },
    { solved: false, moves: 25, undosUsed: 2, timeSpentMs: 45000, timeLimitSeconds: 45, n: 3 },
  ]);
  assert.equal(summary.solvedCount, 1);
  assert.equal(summary.totalRounds, 2);
  assert.equal(summary.accuracy, 50);
  assert.equal(summary.score, 47);
  assert.equal(summary.avgSolveTimeMs, 12000);
});

test("assessment multi-round reducer handles timeout, sandbox untimed mode, and final completion", () => {
  // 1. Live assessment 2-round flow -> timeout on round 1 -> solve/timeout round 2 -> assessment_done
  let st = createInitialBoardState({
    n: 3,
    isAssessment: true,
    untimed: false,
    roundIndex: 0,
    totalRounds: 2,
    salt: 101,
  });
  st = slidingPuzzleReducer(st, { type: "TIMEOUT" });
  assert.equal(st.phase, "timeout");
  assert.equal(st.assessmentResults.length, 1);
  assert.equal(st.assessmentResults[0].solved, false);

  st = slidingPuzzleReducer(st, { type: "NEXT_ASSESSMENT_ROUND", now: Date.now() });
  assert.equal(st.phase, "playing");
  assert.equal(st.roundIndex, 1);
  assert.equal(st.assessmentResults.length, 1);

  st = slidingPuzzleReducer(st, { type: "TIMEOUT" });
  st = slidingPuzzleReducer(st, { type: "NEXT_ASSESSMENT_ROUND", now: Date.now() });
  assert.equal(st.phase, "assessment_done");
  assert.equal(st.assessmentResults.length, 2);

  // 2. Preview sandbox (untimed) ignores TIMEOUT events cleanly
  const sandbox = createInitialBoardState({
    n: 3,
    isAssessment: true,
    untimed: true,
    roundIndex: 0,
    totalRounds: 3,
    salt: 202,
  });
  const afterTimeout = slidingPuzzleReducer(sandbox, { type: "TIMEOUT" });
  assert.equal(afterTimeout.phase, "playing");
  assert.equal(afterTimeout.untimed, true);
});
