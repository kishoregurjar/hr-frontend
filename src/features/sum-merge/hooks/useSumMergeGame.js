"use client";

import { useCallback, useEffect, useReducer, useRef, useState } from "react";
import { MERGE_ANIMATION_DURATION_MS } from "../lib/config";
import { formatTileLabel } from "../lib/constants";
import { createSessionSalt, getDailyUtcDateKey } from "../lib/rng";
import {
  initialSumMergeState,
  sumMergeReducer,
} from "../lib/reducer";
import { getTilesLeft, isDeadEnd } from "../lib/rules";
import { calculateSumMergeSummary } from "../lib/scoring";
import { findSolution } from "../lib/solver";
import {
  DEFAULT_SAVED_PROGRESS,
  loadSumMergeProgress,
  saveSumMergeProgress,
} from "../lib/storage";

export function useSumMergeGame({
  isAssessment = false,
  untimed = false,
  initialDifficulty = "easy",
  totalLevels = 3,
  seedContext = "",
  onComplete = null,
} = {}) {
  const [state, dispatch] = useReducer(sumMergeReducer, initialSumMergeState);
  const [savedProgress, setSavedProgress] = useState(DEFAULT_SAVED_PROGRESS);
  const [hydratedStorage, setHydratedStorage] = useState(false);
  const [announcement, setAnnouncement] = useState("");

  const workerRef = useRef(null);
  const workerReqRef = useRef(0);
  const pendingWorkerMapRef = useRef(new Map());
  const transitionTimerRef = useRef(null);
  const completedNotifiedRef = useRef(false);
  const prevBoardRef = useRef(state.board);

  // Initialize solver Web Worker safely (falls back cleanly if unsupported)
  useEffect(() => {
    if (typeof window === "undefined" || typeof Worker === "undefined") {
      return undefined;
    }

    const pendingMap = pendingWorkerMapRef.current;
    let worker = null;
    try {
      worker = new Worker(
        new URL("../workers/solver.worker.js", import.meta.url)
      );
      worker.onmessage = (event) => {
        const { requestId, ok, solution } = event.data || {};
        const pending = pendingMap.get(requestId);
        if (!pending) return;
        pendingMap.delete(requestId);
        clearTimeout(pending.timeoutId);
        pending.resolve(ok ? solution : null);
      };
      worker.onerror = () => {
        for (const [, pending] of pendingMap) {
          clearTimeout(pending.timeoutId);
          pending.resolve(null);
        }
        pendingMap.clear();
      };
      workerRef.current = worker;
    } catch {
      workerRef.current = null;
    }

    return () => {
      if (worker) worker.terminate();
      workerRef.current = null;
      for (const [, pending] of pendingMap) {
        clearTimeout(pending.timeoutId);
        pending.resolve(null);
      }
      pendingMap.clear();
    };
  }, []);

  const solveAsync = useCallback((board, size) => {
    if (size <= 4 || !workerRef.current) {
      return Promise.resolve(
        findSolution(board, size, { maxNodes: 25000, timeoutMs: 400 })
      );
    }

    return new Promise((resolve) => {
      const requestId = ++workerReqRef.current;
      const timeoutId = setTimeout(() => {
        pendingWorkerMapRef.current.delete(requestId);
        resolve(findSolution(board, size, { maxNodes: 10000, timeoutMs: 180 }));
      }, 950);

      pendingWorkerMapRef.current.set(requestId, { resolve, timeoutId });
      workerRef.current.postMessage({
        requestId,
        board,
        size,
        maxNodes: 35000,
        timeoutMs: 800,
      });
    });
  }, []);

  // Load saved progress in effect (prevents SSR hydration mismatch) or initialize Assessment mode
  useEffect(() => {
    if (isAssessment) {
      const salt = createSessionSalt(`${seedContext}:${initialDifficulty}`);
      dispatch({
        type: "LOAD_BOARD",
        mode: "assessment",
        difficulty: initialDifficulty,
        levelNumber: 1,
        isAssessment: true,
        untimed,
        salt,
        assessmentRoundIndex: 0,
        assessmentTotalRounds: Math.max(1, Number(totalLevels) || 3),
      });
      setHydratedStorage(true);
      return;
    }

    const loaded = loadSumMergeProgress();
    setSavedProgress(loaded);
    if (loaded.activeGame) {
      dispatch({ type: "RESTORE_SAVED", activeGame: loaded.activeGame });
    } else {
      dispatch({
        type: "LOAD_BOARD",
        mode: "play",
        difficulty: initialDifficulty,
        levelNumber: loaded.unlockedLevels?.[initialDifficulty] || 1,
        isAssessment: false,
        untimed: false,
      });
    }
    setHydratedStorage(true);
  }, [isAssessment, untimed, initialDifficulty, totalLevels, seedContext]);

  // Auto-save standalone state when playing
  useEffect(() => {
    if (!hydratedStorage || isAssessment) return;

    setSavedProgress((prev) => {
      const next = {
        ...prev,
        unlockedLevels: { ...prev.unlockedLevels },
        bestTimesMs: { ...prev.bestTimesMs },
        dailyCompleted: { ...prev.dailyCompleted },
      };

      if (state.won) {
        if (state.mode === "play") {
          const curUnlocked = next.unlockedLevels[state.difficulty] || 1;
          next.unlockedLevels[state.difficulty] = Math.max(
            curUnlocked,
            state.levelNumber + 1
          );
          const bestKey = `${state.difficulty}-${state.levelNumber}`;
          if (!next.bestTimesMs[bestKey] || state.elapsedMs < next.bestTimesMs[bestKey]) {
            next.bestTimesMs[bestKey] = state.elapsedMs;
          }
        } else if (state.mode === "daily") {
          next.dailyCompleted[getDailyUtcDateKey()] = state.elapsedMs;
        }
        next.activeGame = null;
      } else {
        next.activeGame = {
          mode: state.mode,
          difficulty: state.difficulty,
          levelNumber: state.levelNumber,
          size: state.size,
          seed: state.seed,
          targetTotal: state.targetTotal,
          board: state.board,
          initialBoard: state.initialBoard,
          solution: state.solution,
          historyBoards: state.history.map((h) => h.board),
          elapsedMs: state.elapsedMs,
          moves: state.moves,
          hintsUsed: state.hintsUsed,
          undosUsed: state.undosUsed,
        };
      }

      saveSumMergeProgress(next);
      return next;
    });
  }, [
    hydratedStorage,
    isAssessment,
    state.board,
    state.won,
    state.mode,
    state.difficulty,
    state.levelNumber,
    state.size,
    state.seed,
    state.targetTotal,
    state.initialBoard,
    state.solution,
    state.history,
    state.elapsedMs,
    state.moves,
    state.hintsUsed,
    state.undosUsed,
  ]);

  // Pause stopwatch on hidden browser tab and resume when visible again
  useEffect(() => {
    if (typeof document === "undefined") return undefined;
    const handleVisibility = () => {
      if (document.visibilityState === "hidden") {
        dispatch({ type: "PAUSE_TIMER", now: Date.now() });
      } else if (document.visibilityState === "visible") {
        dispatch({ type: "RESUME_TIMER", now: Date.now() });
      }
    };
    document.addEventListener("visibilitychange", handleVisibility);
    return () => document.removeEventListener("visibilitychange", handleVisibility);
  }, []);

  // Auto-clear transient pop/shake visuals cleanly
  useEffect(() => {
    if (state.popIndex === null && state.shakeIndex === null) return undefined;
    const id = setTimeout(() => {
      dispatch({ type: "CLEAR_EFFECTS" });
    }, MERGE_ANIMATION_DURATION_MS + 40);
    return () => clearTimeout(id);
  }, [state.popIndex, state.shakeIndex]);

  // Fallback cleanup for exiting animated tiles in case transitionend doesn't fire (e.g. reduced motion)
  useEffect(() => {
    if (state.exitingTiles.length === 0) return undefined;
    const latest = state.exitingTiles[state.exitingTiles.length - 1];
    const id = setTimeout(() => {
      dispatch({ type: "CLEAR_EXITING", key: latest.key });
    }, MERGE_ANIMATION_DURATION_MS + 80);
    return () => clearTimeout(id);
  }, [state.exitingTiles]);

  // Auto-advance assessment levels cleanly after brief win / timeout feedback
  useEffect(() => {
    if (transitionTimerRef.current) {
      clearTimeout(transitionTimerRef.current);
      transitionTimerRef.current = null;
    }

    if (!isAssessment) return undefined;

    if (state.phase === "won") {
      transitionTimerRef.current = setTimeout(() => {
        dispatch({ type: "NEXT_ASSESSMENT_LEVEL", now: Date.now() });
      }, 950);
    } else if (state.phase === "timeout") {
      transitionTimerRef.current = setTimeout(() => {
        dispatch({ type: "NEXT_ASSESSMENT_LEVEL", now: Date.now() });
      }, 900);
    }

    return () => {
      if (transitionTimerRef.current) {
        clearTimeout(transitionTimerRef.current);
      }
    };
  }, [isAssessment, state.phase, state.assessmentRoundIndex]);

  // Notify assessment runner when all 3 assessment levels finish
  useEffect(() => {
    if (
      isAssessment &&
      state.phase === "assessment_done" &&
      typeof onComplete === "function" &&
      !completedNotifiedRef.current
    ) {
      completedNotifiedRef.current = true;
      const summary = calculateSumMergeSummary(state.assessmentResults);
      const timeSec = Math.max(1, Math.round(summary.totalTimeMs / 1000));
      onComplete({
        score: summary.score,
        rawScore: summary.score,
        normalizedScore: summary.score,
        accuracy: summary.accuracy,
        moves: summary.totalMoves,
        hintsUsed: summary.totalHints,
        undosUsed: summary.totalUndos,
        restartsUsed: summary.totalRestarts,
        solvedCount: summary.solvedCount,
        totalQuestions: summary.totalLevels,
        difficulty: state.difficulty,
        avgSolveTimeMs: summary.avgSolveTimeMs,
        timeSpent: timeSec,
        timeTaken: timeSec,
        levelResults: state.assessmentResults,
        status: "COMPLETED",
      });
    } else if (state.phase === "playing") {
      completedNotifiedRef.current = false;
    }
  }, [
    isAssessment,
    state.phase,
    state.assessmentResults,
    state.difficulty,
    onComplete,
  ]);

  // Polite aria-live announcements on merge
  useEffect(() => {
    if (prevBoardRef.current !== state.board && state.moves > 0 && state.popIndex !== null) {
      const mergedVal = state.board[state.popIndex];
      const left = getTilesLeft(state.board);
      setAnnouncement(
        `Merged into ${formatTileLabel(mergedVal)}. ${left} ${left === 1 ? "tile" : "tiles"} left.`
      );
    }
    prevBoardRef.current = state.board;
  }, [state.board, state.moves, state.popIndex]);

  const selectTile = useCallback((index) => {
    dispatch({ type: "SELECT", index, now: Date.now() });
  }, []);

  const mergeTiles = useCallback((fromIndex, toIndex) => {
    dispatch({ type: "MERGE", fromIndex, toIndex, now: Date.now() });
  }, []);

  const undoMove = useCallback(() => {
    dispatch({ type: "UNDO" });
  }, []);

  const restartLevel = useCallback(() => {
    dispatch({ type: "RESTART", now: Date.now() });
  }, []);

  const switchModeOrDifficulty = useCallback(
    ({ mode = state.mode, difficulty = state.difficulty, levelNumber } = {}) => {
      const unlocked = savedProgress?.unlockedLevels?.[difficulty] || 1;
      const targetLevel =
        levelNumber ?? (mode === "play" ? unlocked : 1);
      dispatch({
        type: "LOAD_BOARD",
        mode,
        difficulty,
        levelNumber: targetLevel,
        isAssessment: false,
        untimed: false,
        salt: createSessionSalt(`${mode}:${difficulty}:${targetLevel}`),
        now: Date.now(),
      });
    },
    [state.mode, state.difficulty, savedProgress]
  );

  const nextLevel = useCallback(() => {
    const nextLvl = state.levelNumber + 1;
    dispatch({
      type: "LOAD_BOARD",
      mode: state.mode === "unlimited" ? "unlimited" : "play",
      difficulty: state.difficulty,
      levelNumber: nextLvl,
      isAssessment: false,
      untimed: false,
      salt: createSessionSalt(`${state.difficulty}:${nextLvl}`),
      now: Date.now(),
    });
  }, [state.mode, state.difficulty, state.levelNumber]);

  const handleTimeout = useCallback(() => {
    dispatch({ type: "TIMEOUT" });
  }, []);

  const clearExitingTile = useCallback((key) => {
    dispatch({ type: "CLEAR_EXITING", key });
  }, []);

  const dismissToast = useCallback(() => {
    dispatch({ type: "DISMISS_TOAST" });
  }, []);

  const requestHint = useCallback(async () => {
    // Disallow automated solver hints in live candidate assessments
    if (state.phase !== "playing" || (isAssessment && !untimed)) return;

    // 1. Check current board first if not trivially dead-end
    if (!isDeadEnd(state.board, state.size)) {
      const currentSolution = await solveAsync(state.board, state.size);
      if (currentSolution && currentSolution.length > 0) {
        dispatch({
          type: "APPLY_HINT",
          stepsBack: 0,
          hintMove: currentSolution[0],
        });
        return;
      }
    }

    // 2. Dead end detected: step back through history to find last solvable state
    for (let back = 1; back <= state.history.length; back++) {
      const idx = state.history.length - back;
      const candidateBoard =
        idx === 0 && back === state.history.length
          ? state.initialBoard
          : state.history[idx]?.board;
      if (!candidateBoard) continue;
      const sol = await solveAsync(candidateBoard, state.size);
      if (sol && sol.length > 0) {
        dispatch({
          type: "APPLY_HINT",
          stepsBack: back,
          hintMove: sol[0],
          toastMessage: "Went back to your last good move",
        });
        return;
      }
    }

    // 3. Fallback to initial board + stored solution if history check exhausted
    if (state.solution && state.solution.length > 0 && state.history.length > 0) {
      dispatch({
        type: "APPLY_HINT",
        stepsBack: state.history.length,
        hintMove: state.solution[0],
        toastMessage: "Went back to your last good move",
      });
      return;
    }

    dispatch({ type: "MARK_DEAD_END", deadEnd: true });
  }, [
    isAssessment,
    untimed,
    state.phase,
    state.board,
    state.size,
    state.history,
    state.initialBoard,
    state.solution,
    solveAsync,
  ]);

  return {
    state,
    savedProgress,
    announcement,
    selectTile,
    mergeTiles,
    undoMove,
    restartLevel,
    switchModeOrDifficulty,
    nextLevel,
    requestHint,
    handleTimeout,
    clearExitingTile,
    dismissToast,
  };
}
