import test from "node:test";
import assert from "node:assert/strict";

import { DIR, PIPE_MASKS, TILE_KIND } from "../src/features/pipe-puzzle/lib/constants.js";
import {
  DIFFICULTY_LEVELS,
  PRACTICE_LEVELS,
  TEST_LEVELS,
  getLevelsForMode,
} from "../src/features/pipe-puzzle/lib/config.js";
import {
  createSessionSalt,
  initialPipePuzzleState,
  pipePuzzleReducer,
} from "../src/features/pipe-puzzle/lib/reducer.js";
import { calculatePipePuzzleSummary } from "../src/features/pipe-puzzle/lib/scoring.js";
import {
  oppositeDirection,
  getNeighbourCoords,
  maskFromDirections,
} from "../src/features/pipe-puzzle/lib/helpers.js";
import { validatePipePath } from "../src/features/pipe-puzzle/lib/validate.js";
import { generatePipePuzzle } from "../src/features/pipe-puzzle/lib/generator.js";

function pipe(mask, id = "p") {
  return { id, mask, kind: TILE_KIND.PIPE, fixed: false };
}
function start(mask, id = "s") {
  return { id, mask, kind: TILE_KIND.START, fixed: true };
}
function end(mask, id = "e") {
  return { id, mask, kind: TILE_KIND.END, fixed: true };
}
function empty(id = "x") {
  return { id, mask: 0, kind: TILE_KIND.EMPTY, fixed: true };
}

test("Pipe Puzzle Mask Helpers", async (t) => {
  await t.test("oppositeDirection returns opposite cardinal bit", () => {
    assert.equal(oppositeDirection(DIR.N), DIR.S);
    assert.equal(oppositeDirection(DIR.S), DIR.N);
    assert.equal(oppositeDirection(DIR.E), DIR.W);
    assert.equal(oppositeDirection(DIR.W), DIR.E);
  });

  await t.test("getNeighbourCoords computes exact row/col offsets", () => {
    assert.deepEqual(getNeighbourCoords(2, 2, DIR.N), { row: 1, col: 2 });
    assert.deepEqual(getNeighbourCoords(2, 2, DIR.E), { row: 2, col: 3 });
    assert.deepEqual(getNeighbourCoords(2, 2, DIR.S), { row: 3, col: 2 });
    assert.deepEqual(getNeighbourCoords(2, 2, DIR.W), { row: 2, col: 1 });
  });

  await t.test("maskFromDirections derives straight and corner masks", () => {
    assert.equal(maskFromDirections(DIR.N, DIR.S), PIPE_MASKS.VERTICAL);
    assert.equal(maskFromDirections(DIR.E, DIR.W), PIPE_MASKS.HORIZONTAL);
    assert.equal(maskFromDirections(DIR.N, DIR.E), PIPE_MASKS.CORNER_NE);
    assert.equal(maskFromDirections(DIR.E, DIR.S), PIPE_MASKS.CORNER_ES);
    assert.equal(maskFromDirections(DIR.S, DIR.W), PIPE_MASKS.CORNER_SW);
    assert.equal(maskFromDirections(DIR.W, DIR.N), PIPE_MASKS.CORNER_WN);
    assert.equal(maskFromDirections(DIR.N, DIR.N), 0);
  });
});

test("Pipe Puzzle validatePipePath", async (t) => {
  await t.test("accepts solved straight line", () => {
    // 3x3: row 0 = START(E) -> HORIZONTAL -> END(W)
    const grid = [
      start(DIR.E), pipe(PIPE_MASKS.HORIZONTAL), end(DIR.W),
      empty(), empty(), empty(),
      empty(), empty(), empty(),
    ];
    const res = validatePipePath(grid, 3);
    assert.equal(res.solved, true);
    assert.deepEqual(res.pathCells, [0, 1, 2]);
  });

  await t.test("accepts solved path with corners", () => {
    // 3x3: (0,2) START(W) -> (0,1) E|S -> (1,1) N|S -> (2,1) N|W -> (2,0) END(E)
    const grid = [
      empty(), pipe(PIPE_MASKS.CORNER_ES), start(DIR.W),
      empty(), pipe(PIPE_MASKS.VERTICAL), empty(),
      end(DIR.E), pipe(PIPE_MASKS.CORNER_WN), empty(),
    ];
    const res = validatePipePath(grid, 3);
    assert.equal(res.solved, true);
    assert.deepEqual(res.pathCells, [2, 1, 4, 7, 6]);
  });

  await t.test("rejects broken path (mismatched opening)", () => {
    const grid = [
      start(DIR.E), pipe(PIPE_MASKS.VERTICAL), end(DIR.W),
      empty(), empty(), empty(),
      empty(), empty(), empty(),
    ];
    const res = validatePipePath(grid, 3);
    assert.equal(res.solved, false);
    assert.equal(res.reason, "MISMATCHED_OPENING");
  });

  await t.test("rejects path leaving the grid", () => {
    // START(N) at row 0 points out of bounds
    const grid = [
      start(DIR.N), empty(), end(DIR.W),
      empty(), empty(), empty(),
      empty(), empty(), empty(),
    ];
    const res = validatePipePath(grid, 3);
    assert.equal(res.solved, false);
    assert.equal(res.reason, "OUT_OF_BOUNDS");
  });

  await t.test("rejects loop without crashing", () => {
    // 3x3 cycle: START(E) -> (0,1 E|S) -> (1,1 N|E) -> (1,2 S|W) -> (2,2 N|W) -> (2,1 E|N) -> loops back to (1,1)!
    // Wait: (1,1) can't have 3 openings, so test loop back into START(E) at (0,0) via (1,0 N|E) if START had N,
    // OR loop guard via visited set when END isn't reached and cycle enters START or visited cell.
    // Let's make START at (0,0) opening S -> (1,0 N|E) -> (1,1 W|N) -> (0,1 S|W) -> back to (0,0)!
    // (0,0) only opens S so (0,1) W hits MISMATCHED_OPENING unless (0,0) opened E too;
    // Wait: if (0,0) opens S, and path goes (0,0 S)->(1,0 N|E)->(1,1 W|S)->(2,1 N|W)->(2,0 E|N)->(1,0)!
    // Since (1,0) already visited (entry N, exit E), entering (1,0) from S hits MISMATCHED_OPENING;
    // Even simpler: START at (1,0) opens N -> (0,0 S|E) -> (0,1 W|S) -> (1,1 N|W) -> (1,0)?
    // Because visited is checked BEFORE mask matching in validatePipePath, ANY cycle returning to START or a visited cell triggers LOOP_DETECTED!
    const grid = [
      pipe(PIPE_MASKS.CORNER_ES), pipe(PIPE_MASKS.CORNER_SW), empty(),
      start(DIR.N), pipe(PIPE_MASKS.CORNER_WN), end(DIR.W),
      empty(), empty(), empty(),
    ];
    const res = validatePipePath(grid, 3);
    assert.equal(res.solved, false);
    assert.equal(res.reason, "LOOP_DETECTED");
  });

  await t.test("rejects when END is reached but END opening faces away", () => {
    // (0,0) START(E) -> (0,1 E|W) -> (0,2) END(N) (faces away from W!)
    const grid = [
      start(DIR.E), pipe(PIPE_MASKS.HORIZONTAL), end(DIR.N),
      empty(), empty(), empty(),
      empty(), empty(), empty(),
    ];
    const res = validatePipePath(grid, 3);
    assert.equal(res.solved, false);
    assert.equal(res.reason, "MISMATCHED_OPENING");
  });
});

test("Pipe Puzzle Generator across 200 seeds and all difficulty level configs", () => {
  const allConfigs = [
    ...PRACTICE_LEVELS.map((c, idx) => ({ ...c, _tag: `practice-${idx + 1}` })),
    ...DIFFICULTY_LEVELS.easy.map((c, idx) => ({ ...c, _tag: `easy-${idx + 1}` })),
    ...DIFFICULTY_LEVELS.medium.map((c, idx) => ({ ...c, _tag: `medium-${idx + 1}` })),
    ...DIFFICULTY_LEVELS.hard.map((c, idx) => ({ ...c, _tag: `hard-${idx + 1}` })),
  ];
  for (const config of allConfigs) {
    for (let i = 0; i < 200; i++) {
      const seed = 10000 + (config.tier || config.level || 1) * 1000 + i;
      const { grid, solvedGrid, gridSize } = generatePipePuzzle(config, seed);

      // 1. Stored solved arrangement passes validate
      const solvedCheck = validatePipePath(solvedGrid, gridSize);
      assert.equal(
        solvedCheck.solved,
        true,
        `Solved grid failed for ${config._tag}, seed ${seed}: ${solvedCheck.reason}`
      );

      // 2. Generated puzzle is NOT solved at start
      const initialCheck = validatePipePath(grid, gridSize);
      assert.equal(
        initialCheck.solved,
        false,
        `Generated puzzle started already solved for ${config._tag}, seed ${seed}`
      );

      // 3. Multiset of tiles matches solvedGrid
      const sig = (arr) =>
        arr
          .map((t) => `${t.kind}:${t.mask}:${t.fixed}`)
          .sort()
          .join("|");
      assert.equal(sig(grid), sig(solvedGrid));
    }
  }
});

test("Pipe Puzzle Reducer Flow & Edge Cases", async (t) => {
  await t.test("Practice mode runs 3 questions, ignores fixed tiles, supports select/deselect/undo", () => {
    let state = pipePuzzleReducer(initialPipePuzzleState, {
      type: "START_MODE",
      mode: "practice",
      salt: 42,
      now: 1000,
    });
    assert.equal(state.phase, "playing");
    assert.equal(state.levels.length, 3);
    assert.equal(state.gridSize, 5);

    const movableIndices = state.grid
      .map((tile, idx) => (!tile.fixed && tile.kind === TILE_KIND.PIPE ? idx : -1))
      .filter((idx) => idx !== -1);
    const fixedIndex = state.grid.findIndex((tile) => tile.fixed);

    // Selecting a fixed tile does nothing
    const afterFixed = pipePuzzleReducer(state, { type: "SELECT", index: fixedIndex });
    assert.equal(afterFixed.selectedIndex, null);

    // Selecting and tapping same tile deselects
    state = pipePuzzleReducer(state, { type: "SELECT", index: movableIndices[0] });
    assert.equal(state.selectedIndex, movableIndices[0]);
    state = pipePuzzleReducer(state, { type: "SELECT", index: movableIndices[0] });
    assert.equal(state.selectedIndex, null);

    // Selecting two movable tiles swaps and increments moves; Undo restores grid
    const firstTileId = state.grid[movableIndices[0]].id;
    const secondTileId = state.grid[movableIndices[1]].id;
    state = pipePuzzleReducer(state, { type: "SELECT", index: movableIndices[0] });
    state = pipePuzzleReducer(state, { type: "SELECT", index: movableIndices[1], now: 2000 });
    assert.equal(state.moves, 1);
    assert.equal(state.grid[movableIndices[0]].id, secondTileId);
    assert.equal(state.grid[movableIndices[1]].id, firstTileId);

    if (state.phase === "playing") {
      state = pipePuzzleReducer(state, { type: "UNDO" });
      assert.equal(state.grid[movableIndices[0]].id, firstTileId);
    }
  });

  await t.test("Solving locks input against taps/timeouts and Test mode progresses 10 questions", () => {
    // 3x3 single-swap-to-solve test state
    const nearSolved = [
      start(DIR.E), pipe(PIPE_MASKS.VERTICAL, "p1"), end(DIR.W),
      empty("x1"), pipe(PIPE_MASKS.HORIZONTAL, "p2"), empty("x2"),
      empty("x3"), empty("x4"), empty("x5"),
    ];
    let state = {
      ...initialPipePuzzleState,
      mode: "practice",
      levels: PRACTICE_LEVELS,
      phase: "playing",
      questionIndex: 0,
      levelConfig: PRACTICE_LEVELS[0],
      grid: nearSolved,
      gridSize: 3,
      questionStartedAt: 5000,
    };

    state = pipePuzzleReducer(state, { type: "SWAP", fromIndex: 1, toIndex: 4, now: 8500 });
    assert.equal(state.phase, "solving");
    assert.deepEqual(state.solvedPath, [0, 1, 2]);
    assert.equal(state.questionResults[0].solved, true);
    assert.equal(state.questionResults[0].timeSpentMs, 3500);

    // Simultaneous timeout after solve and taps during dot animation are ignored
    const afterTimeout = pipePuzzleReducer(state, { type: "TIMEOUT" });
    assert.equal(afterTimeout.phase, "solving");
    assert.equal(afterTimeout.questionResults.length, 1);

    // Hard test mode runs 10 questions via TIMEOUT -> NEXT -> results
    let testState = pipePuzzleReducer(initialPipePuzzleState, {
      type: "START_MODE",
      mode: "test",
      difficulty: "hard",
      salt: 77,
      now: 1000,
    });
    assert.equal(testState.levels.length, 10);
    for (let q = 0; q < 10; q++) {
      assert.equal(testState.questionIndex, q);
      assert.equal(testState.phase, "playing");
      testState = pipePuzzleReducer(testState, { type: "TIMEOUT" });
      assert.equal(testState.phase, "timeout");
      testState = pipePuzzleReducer(testState, { type: "NEXT", now: 2000 + q * 100 });
    }
    assert.equal(testState.phase, "results");
    assert.equal(testState.questionResults.length, 10);
    assert.equal(testState.questionResults[9].gridSize, 7);

    // Easy (5 Qs) & Medium (7 Qs) difficulty counts
    const easyState = pipePuzzleReducer(initialPipePuzzleState, {
      type: "START_MODE",
      mode: "test",
      difficulty: "easy",
      salt: 123,
    });
    assert.equal(easyState.levels.length, 5);
    assert.equal(easyState.gridSize, 5);

    const mediumState = pipePuzzleReducer(initialPipePuzzleState, {
      type: "START_MODE",
      mode: "test",
      difficulty: "medium",
      salt: 456,
    });
    assert.equal(mediumState.levels.length, 7);

    // Preview / sandbox untimed mode ignores TIMEOUT
    const untimedState = pipePuzzleReducer(initialPipePuzzleState, {
      type: "START_MODE",
      mode: "test",
      difficulty: "medium",
      untimed: true,
      salt: 789,
    });
    assert.equal(untimedState.untimed, true);
    const afterTimeoutInPreview = pipePuzzleReducer(untimedState, { type: "TIMEOUT" });
    assert.equal(afterTimeoutInPreview.phase, "playing");
  });
});

test("Pipe Puzzle Shuffling Across Assessments & Scoring", async (t) => {
  await t.test("Two assessments with identical difficulty receive different shuffled puzzles", () => {
    const saltA = createSessionSalt("assessment-A:medium");
    const saltB = createSessionSalt("assessment-B:medium");

    const stateA = pipePuzzleReducer(initialPipePuzzleState, {
      type: "START_MODE",
      mode: "test",
      difficulty: "medium",
      salt: saltA,
    });
    const stateB = pipePuzzleReducer(initialPipePuzzleState, {
      type: "START_MODE",
      mode: "test",
      difficulty: "medium",
      salt: saltB,
    });

    const boardSig = (grid) => grid.map((t) => `${t.kind}:${t.mask}`).join(",");
    assert.notEqual(boardSig(stateA.grid), boardSig(stateB.grid));

    const levelsA = getLevelsForMode("test", "medium", 101);
    const levelsB = getLevelsForMode("test", "medium", 202);
    assert.equal(levelsA.length, 7);
    assert.equal(levelsB.length, 7);
  });

  await t.test("calculatePipePuzzleSummary rewards completion speed and swap efficiency", () => {
    const zeroSummary = calculatePipePuzzleSummary([
      { solved: false, timeSpentMs: 22000, timeLimitSeconds: 22, moves: 6, optimalMoves: 3 },
      { solved: false, timeSpentMs: 22000, timeLimitSeconds: 22, moves: 4, optimalMoves: 3 },
    ]);
    assert.equal(zeroSummary.score, 0);
    assert.equal(zeroSummary.accuracy, 0);

    const fastOptimal = calculatePipePuzzleSummary([
      { solved: true, timeSpentMs: 2000, timeLimitSeconds: 20, moves: 3, optimalMoves: 3 },
      { solved: true, timeSpentMs: 2000, timeLimitSeconds: 20, moves: 2, optimalMoves: 2 },
    ]);
    assert.equal(fastOptimal.score, 98);
    assert.equal(fastOptimal.accuracy, 100);

    const slowNoisy = calculatePipePuzzleSummary([
      { solved: true, timeSpentMs: 19000, timeLimitSeconds: 20, moves: 12, optimalMoves: 3 },
      { solved: true, timeSpentMs: 19000, timeLimitSeconds: 20, moves: 10, optimalMoves: 2 },
    ]);
    assert.ok(slowNoisy.score < fastOptimal.score && slowNoisy.score >= 80);
    assert.ok(slowNoisy.accuracy < fastOptimal.accuracy && slowNoisy.accuracy >= 70);
  });
});
