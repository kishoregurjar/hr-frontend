import test from "node:test";
import assert from "node:assert/strict";

import {
  EMPTY,
  X2,
  encodePlusWildcard,
} from "../src/features/sum-merge/lib/constants.js";
import {
  DIFFICULTY_CONFIG,
  SUM_MERGE_DIFFICULTIES,
  buildLevelConfig,
} from "../src/features/sum-merge/lib/config.js";
import {
  getDailySeed,
  getLevelSeed,
} from "../src/features/sum-merge/lib/rng.js";
import {
  applyMove,
  areOrthogonalAdjacent,
  canMerge,
  getMergedValue,
  getTilesLeft,
  isDeadEnd,
  isValidMove,
  isWon,
} from "../src/features/sum-merge/lib/rules.js";
import { generateSumMergePuzzle } from "../src/features/sum-merge/lib/generator.js";
import { findSolution, isSolvable } from "../src/features/sum-merge/lib/solver.js";
import { calculateSumMergeSummary } from "../src/features/sum-merge/lib/scoring.js";
import { validateSavedPayload } from "../src/features/sum-merge/lib/storage.js";
import {
  initialSumMergeState,
  sumMergeReducer,
} from "../src/features/sum-merge/lib/reducer.js";

test("Sum Merge Rules & Wildcards", async (t) => {
  await t.test("orthogonal equal neighbours merge; unequal, diagonals, and gaps do not", () => {
    // 3x3:
    // [2, 2, 4]
    // [8, 0, 4]
    // [4, 2, 8]
    const board = [
      2, 2, 4,
      8, 0, 4,
      4, 2, 8,
    ];
    // Equal orthogonal (0 -> 1)
    assert.equal(isValidMove(board, 0, 1, 3), true);
    // Unequal orthogonal (0 -> 3)
    assert.equal(isValidMove(board, 0, 3, 3), false);
    // Diagonal equal: (0)=2 and (4)=0, check (2)=4 and (4)=0 or (3)=8 and (8)=8 -> (0,0) vs (1,1) vs (2,2)
    const diagBoard = [
      2, 4, 8,
      8, 2, 4,
      4, 8, 2,
    ];
    assert.equal(areOrthogonalAdjacent(0, 4, 3), false);
    assert.equal(isValidMove(diagBoard, 0, 4, 3), false);
    // Across empty cell (3 -> 5: both are separated by index 4 = EMPTY)
    const gapBoard = [
      1, 0, 1,
      4, 0, 4,
      2, 8, 2,
    ];
    assert.equal(isValidMove(gapBoard, 0, 2, 3), false);
    assert.equal(isValidMove(gapBoard, 3, 5, 3), false);
  });

  await t.test("merge direction puts result in target and empties source, removing 1 tile", () => {
    const board = [2, 2, 4, 8]; // 2x2
    const next = applyMove(board, 0, 1);
    assert.equal(next[0], EMPTY);
    assert.equal(next[1], 4);
    assert.equal(getTilesLeft(next), getTilesLeft(board) - 1);
  });

  await t.test("win and dead-end detection", () => {
    const wonBoard = [0, 0, 32, 0];
    assert.equal(isWon(wonBoard), true);
    assert.equal(isDeadEnd(wonBoard, 2), false);

    const deadBoard = [
      2, 4,
      8, 16,
    ];
    assert.equal(isWon(deadBoard), false);
    assert.equal(isDeadEnd(deadBoard, 2), true);
  });

  await t.test("wildcard x2 and +n merge with adjacent numbers but not with each other", () => {
    const plus3 = encodePlusWildcard(3);
    assert.equal(canMerge(X2, 8), true);
    assert.equal(canMerge(plus3, 8), true);
    assert.equal(canMerge(X2, X2), false);
    assert.equal(canMerge(X2, plus3), false);

    assert.equal(getMergedValue(X2, 8), 16);
    assert.equal(getMergedValue(8, X2), 16);
    assert.equal(getMergedValue(plus3, 5), 8);
    assert.equal(getMergedValue(5, plus3), 8);

    const wBoard = [X2, 4, plus3, EMPTY];
    const afterX2 = applyMove(wBoard, 0, 1);
    assert.deepEqual(afterX2, [EMPTY, 8, plus3, EMPTY]);
    const afterPlus = applyMove(afterX2, 2, 1);
    assert.deepEqual(afterPlus, [EMPTY, 11, EMPTY, EMPTY]);
    assert.equal(isWon(afterPlus), true);
  });
});

test("Sum Merge Screenshot Reference Fixture (8 exact merges -> 32 at (2,2))", () => {
  const grid = [
    [2, 2, 4],
    [2, 2, 4],
    [4, 4, 8],
  ];
  let board = grid.flat();
  const N = 3;
  const toIdx = (r, c) => r * N + c;

  // Source -> Target (0-indexed)
  const expectedMoves = [
    [[1, 0], [1, 1]],
    [[0, 0], [0, 1]],
    [[0, 1], [0, 2]],
    [[1, 1], [1, 2]],
    [[2, 0], [2, 1]],
    [[2, 1], [2, 2]],
    [[0, 2], [1, 2]],
    [[1, 2], [2, 2]],
  ];

  for (const [src, dst] of expectedMoves) {
    const f = toIdx(src[0], src[1]);
    const t = toIdx(dst[0], dst[1]);
    assert.equal(isValidMove(board, f, t, N), true, `Illegal move (${src}) -> (${dst})`);
    board = applyMove(board, f, t);
  }

  assert.equal(isWon(board), true);
  assert.equal(getTilesLeft(board), 1);
  assert.equal(board[toIdx(2, 2)], 32);
});

test("Sum Merge Generator & Solver across 300 seeds per difficulty", () => {
  for (const diff of SUM_MERGE_DIFFICULTIES) {
    const spec = DIFFICULTY_CONFIG[diff];
    for (let i = 0; i < 300; i++) {
      const seed = 50000 + i * 37 + spec.size * 1000;
      const lvl = buildLevelConfig(diff, 1, seed);
      const puzzle = generateSumMergePuzzle(lvl, seed);

      assert.equal(puzzle.board.length, spec.size * spec.size);
      assert.equal(isWon(puzzle.board), false);
      assert.equal(
        puzzle.tilesCount,
        spec.size * spec.size,
        `Expected full board (${spec.size * spec.size} tiles) for ${diff} seed ${seed}, got ${puzzle.tilesCount}`
      );
      assert.equal(puzzle.board.includes(EMPTY), false);

      // Verify dynamic scaling across levels 1 -> 2 -> 3
      const lvl2 = buildLevelConfig(diff, 2, seed);
      const lvl3 = buildLevelConfig(diff, 3, seed);
      assert.ok(lvl3.targetTotal >= lvl2.targetTotal && lvl2.targetTotal >= lvl.targetTotal);
      assert.ok(lvl3.minDeadEndBranches >= lvl.minDeadEndBranches);

      // Verify constructed solution leads to single tile == targetTotal
      let b = puzzle.board.slice();
      assert.equal(puzzle.solution.length, puzzle.tilesCount - 1);
      for (const [f, t] of puzzle.solution) {
        assert.equal(isValidMove(b, f, t, spec.size), true);
        b = applyMove(b, f, t);
      }
      assert.equal(isWon(b), true);
      assert.equal(b.find((v) => v !== EMPTY), spec.targetTotal);

      // For 3x3 & 4x4 also verify DFS solver directly finds a solution
      if (spec.size <= 4) {
        assert.equal(isSolvable(puzzle.board, spec.size, { maxNodes: 25000, timeoutMs: 400 }), true);
      }
    }
  }

  // Known unsolvable board returns null
  assert.equal(findSolution([2, 4, 8, 16], 2), null);

  // Determinism & seed uniqueness
  const d1 = getDailySeed(new Date("2026-12-14T01:00:00Z"));
  const d2 = getDailySeed(new Date("2026-12-14T23:59:00Z"));
  const d3 = getDailySeed(new Date("2026-12-15T00:00:00Z"));
  assert.equal(d1, d2);
  assert.notEqual(d1, d3);
  assert.notEqual(getLevelSeed("easy", 1), getLevelSeed("easy", 2));
});

test("Sum Merge Reducer (Undo, Restart, Hint Rewind, Persistence Fallback, Scoring)", () => {
  let state = sumMergeReducer(initialSumMergeState, {
    type: "LOAD_BOARD",
    mode: "play",
    difficulty: "easy",
    levelNumber: 1,
    salt: 11,
    now: 1000,
  });

  const initialSnapshot = state.board.slice();
  const solMove = state.solution[0];
  state = sumMergeReducer(state, {
    type: "MERGE",
    fromIndex: solMove[0],
    toIndex: solMove[1],
    now: 2500,
  });
  assert.equal(state.moves, 1);
  assert.notDeepEqual(state.board, initialSnapshot);

  // Undo restores exact previous board
  state = sumMergeReducer(state, { type: "UNDO" });
  assert.deepEqual(state.board, initialSnapshot);
  assert.equal(state.undosUsed, 1);

  // Restart restores initial board & resets counters
  state = sumMergeReducer(state, {
    type: "MERGE",
    fromIndex: solMove[0],
    toIndex: solMove[1],
    now: 3000,
  });
  state = sumMergeReducer(state, { type: "RESTART", now: 4000 });
  assert.deepEqual(state.board, initialSnapshot);
  assert.equal(state.moves, 0);

  // Assessment mode RESTART preserves countdown deadline & tracks restartsUsed
  let assessState = sumMergeReducer(initialSumMergeState, {
    type: "LOAD_BOARD",
    mode: "assessment",
    difficulty: "medium",
    levelNumber: 1,
    isAssessment: true,
    salt: 99,
    now: 10000,
  });
  const lockedDeadlineStart = assessState.questionStartedAt;
  const assessMove = assessState.solution[0];
  assessState = sumMergeReducer(assessState, {
    type: "MERGE",
    fromIndex: assessMove[0],
    toIndex: assessMove[1],
    now: 14000,
  });
  assessState = sumMergeReducer(assessState, { type: "RESTART", now: 18000 });
  assert.equal(assessState.questionStartedAt, lockedDeadlineStart);
  assert.equal(assessState.restartsUsed, 1);
  assert.equal(assessState.moves, 0);

  // Persistence fallback rejects corrupt / outdated schema gracefully without throwing
  assert.equal(validateSavedPayload(null), null);
  assert.equal(validateSavedPayload({ version: 999, activeGame: {} }), null);
  assert.equal(validateSavedPayload({ version: 1, activeGame: { size: 99 } }).activeGame, null);

  // Assessment scoring sanity (including undo/restart differentiation)
  const summary = calculateSumMergeSummary([
    { solved: true, timeSpentMs: 15000, timeLimitSeconds: 60, moves: 8, hintsUsed: 0, undosUsed: 0, restartsUsed: 0 },
    { solved: false, timeSpentMs: 60000, timeLimitSeconds: 60, moves: 4, hintsUsed: 1, undosUsed: 2, restartsUsed: 1 },
  ]);
  assert.equal(summary.solvedCount, 1);
  assert.equal(summary.score, 48);
  assert.equal(summary.accuracy, 50);

  const retriedSummary = calculateSumMergeSummary([
    { solved: true, timeSpentMs: 15000, timeLimitSeconds: 60, moves: 8, hintsUsed: 0, undosUsed: 2, restartsUsed: 1 },
  ]);
  assert.equal(retriedSummary.score, 91);
  assert.equal(retriedSummary.accuracy, 90);
});
