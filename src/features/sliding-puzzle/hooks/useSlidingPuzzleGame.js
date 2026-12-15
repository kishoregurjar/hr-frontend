"use client";

import { useCallback, useEffect, useReducer, useRef, useState } from "react";
import { difficultyToSize, sizeToDifficultyPreset } from "../lib/config";
import { getArrowTargetIndex } from "../lib/engine";
import { createSessionSalt } from "../lib/rng";
import {
  initialSlidingPuzzleState,
  slidingPuzzleReducer,
} from "../lib/reducer";
import { calculateSlidingPuzzleSummary } from "../lib/scoring";
import { solvePuzzle } from "../lib/solver";
import {
  getBestMoves,
  loadGameState,
  saveGameState,
  updateBestMoves,
} from "../lib/storage";

export function useSlidingPuzzleGame({
  isAssessment = false,
  untimed = false,
  initialDifficulty = "easy",
  totalRoundsOverride = null,
  seedContext = "",
  onComplete = null,
} = {}) {
  const [state, dispatch] = useReducer(
    slidingPuzzleReducer,
    initialSlidingPuzzleState
  );
  const [bestMoves, setBestMoves] = useState(null);

  const workerRef = useRef(null);
  const workerReqRef = useRef(0);
  const pendingMapRef = useRef(new Map());
  const playbackTimerRef = useRef(null);
  const transitionTimerRef = useRef(null);
  const completedNotifiedRef = useRef(false);
  const bestUpdatedForWinRef = useRef(false);

  const clearPlayback = useCallback(() => {
    if (playbackTimerRef.current) {
      clearInterval(playbackTimerRef.current);
      playbackTimerRef.current = null;
    }
  }, []);

  // Initialize solver Web Worker cleanly
  useEffect(() => {
    if (typeof window === "undefined" || typeof Worker === "undefined") {
      return undefined;
    }
    const pendingMap = pendingMapRef.current;
    let worker = null;

    try {
      worker = new Worker(
        new URL("../workers/solver.worker.js", import.meta.url)
      );
      worker.onmessage = (event) => {
        const { requestId, ok, moves } = event.data || {};
        const pending = pendingMap.get(requestId);
        if (!pending) return;
        pendingMap.delete(requestId);
        clearTimeout(pending.timeoutId);
        pending.resolve(ok ? moves : null);
      };
      worker.onerror = () => {
        for (const [, p] of pendingMap) {
          clearTimeout(p.timeoutId);
          p.resolve(null);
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
      for (const [, p] of pendingMap) {
        clearTimeout(p.timeoutId);
        p.resolve(null);
      }
      pendingMap.clear();
    };
  }, []);

  // Initialize board according to Standalone vs Assessment config
  useEffect(() => {
    clearPlayback();
    const n = difficultyToSize(initialDifficulty);
    const preset = sizeToDifficultyPreset(n);
    const totalRounds = isAssessment
      ? Math.max(1, Number(totalRoundsOverride ?? preset.assessmentRounds) || 1)
      : 1;
    const salt = createSessionSalt(`${seedContext}:${initialDifficulty}`);

    dispatch({
      type: "NEW_GAME",
      n,
      isAssessment,
      untimed,
      salt,
      roundIndex: 0,
      totalRounds,
      now: Date.now(),
    });

    if (!isAssessment) {
      setBestMoves(getBestMoves(n));
    }

    return () => {
      clearPlayback();
      if (transitionTimerRef.current) {
        clearTimeout(transitionTimerRef.current);
      }
    };
  }, [
    isAssessment,
    untimed,
    initialDifficulty,
    totalRoundsOverride,
    seedContext,
    clearPlayback,
  ]);

  // Refresh displayed best moves whenever board size changes in standalone
  useEffect(() => {
    if (!isAssessment) {
      setBestMoves(getBestMoves(state.n));
    }
  }, [isAssessment, state.n]);

  // Update standalone best score ONLY if won manually (never when auto-solved)
  useEffect(() => {
    if (isAssessment) return;
    if (state.won && !bestUpdatedForWinRef.current) {
      bestUpdatedForWinRef.current = true;
      if (!state.usedSolver) {
        const nextBest = updateBestMoves(state.n, state.moves);
        setBestMoves(nextBest);
      }
    } else if (!state.won) {
      bestUpdatedForWinRef.current = false;
    }
  }, [isAssessment, state.won, state.usedSolver, state.n, state.moves]);

  // Assessment multi-round advancement
  useEffect(() => {
    if (transitionTimerRef.current) {
      clearTimeout(transitionTimerRef.current);
      transitionTimerRef.current = null;
    }
    if (!isAssessment) return undefined;

    if (state.phase === "won" || state.phase === "timeout") {
      transitionTimerRef.current = setTimeout(() => {
        dispatch({ type: "NEXT_ASSESSMENT_ROUND", now: Date.now() });
      }, 950);
    }

    return () => {
      if (transitionTimerRef.current) clearTimeout(transitionTimerRef.current);
    };
  }, [isAssessment, state.phase, state.roundIndex]);

  // Notify assessment runner upon finishing all rounds
  useEffect(() => {
    if (
      isAssessment &&
      state.phase === "assessment_done" &&
      typeof onComplete === "function" &&
      !completedNotifiedRef.current
    ) {
      completedNotifiedRef.current = true;
      const summary = calculateSlidingPuzzleSummary(state.assessmentResults);
      const timeSec = Math.max(1, Math.round(summary.totalTimeMs / 1000));
      onComplete({
        score: summary.score,
        rawScore: summary.score,
        normalizedScore: summary.score,
        accuracy: summary.accuracy,
        moves: summary.totalMoves,
        undosUsed: summary.totalUndos,
        solvedCount: summary.solvedCount,
        totalQuestions: summary.totalRounds,
        difficulty: sizeToDifficultyPreset(state.n).key,
        avgSolveTimeMs: summary.avgSolveTimeMs,
        timeSpent: timeSec,
        timeTaken: timeSec,
        roundResults: state.assessmentResults,
        status: "COMPLETED",
      });
    } else if (state.phase === "playing") {
      completedNotifiedRef.current = false;
    }
  }, [
    isAssessment,
    state.phase,
    state.assessmentResults,
    state.n,
    onComplete,
  ]);

  const startNewGame = useCallback(
    (nextN = state.n) => {
      clearPlayback();
      const targetN = Number(nextN);
      dispatch({
        type: "NEW_GAME",
        n: targetN,
        isAssessment,
        untimed,
        totalRounds: state.totalRounds,
        roundIndex: 0,
        salt: createSessionSalt(`manual:${seedContext}:${targetN}`),
        now: Date.now(),
      });
    },
    [state.n, state.totalRounds, isAssessment, untimed, seedContext, clearPlayback]
  );

  const slideAtIndex = useCallback((index) => {
    dispatch({ type: "SLIDE", index, now: Date.now() });
  }, []);

  const handleArrowMove = useCallback(
    (key) => {
      const targetIdx = getArrowTargetIndex(state.tiles, state.n, key);
      if (targetIdx !== null) {
        dispatch({ type: "SLIDE", index: targetIdx, now: Date.now() });
      }
    },
    [state.tiles, state.n]
  );

  const undoMove = useCallback(() => {
    dispatch({ type: "UNDO" });
  }, []);

  const saveCurrentGame = useCallback(() => {
    const runningElapsed =
      state.started && state.timerStartedAt && !state.won
        ? state.elapsed + Math.max(0, Date.now() - state.timerStartedAt)
        : state.elapsed;
    const saved = saveGameState({
      n: state.n,
      tiles: state.tiles,
      moves: state.moves,
      elapsed: runningElapsed,
    });
    dispatch({
      type: "SET_STATUS",
      message: saved ? "Game saved." : "Could not save game.",
    });
  }, [state.n, state.tiles, state.moves, state.elapsed, state.started, state.timerStartedAt, state.won]);

  const loadSavedGame = useCallback(() => {
    clearPlayback();
    const res = loadGameState();
    if (!res.ok || !res.state) {
      dispatch({
        type: "SET_STATUS",
        message: res.error || "Saved game is corrupted",
      });
      return;
    }
    dispatch({ type: "LOAD_SAVED", saved: res.state });
  }, [clearPlayback]);

  const runSolverAsync = useCallback((tiles, n) => {
    if (!workerRef.current) {
      return Promise.resolve(solvePuzzle(tiles, n, { timeLimitMs: 6000 }));
    }
    return new Promise((resolve) => {
      const requestId = ++workerReqRef.current;
      const timeoutId = setTimeout(() => {
        pendingMapRef.current.delete(requestId);
        resolve(null);
      }, 6500);
      pendingMapRef.current.set(requestId, { resolve, timeoutId });
      workerRef.current.postMessage({ requestId, tiles, n, timeLimitMs: 6000 });
    });
  }, []);

  const solveAutomatically = useCallback(async () => {
    if ((isAssessment && !untimed) || state.busy || state.won || state.n >= 5) {
      return;
    }

    dispatch({
      type: "SET_BUSY",
      busy: true,
      usedSolver: true,
      statusMessage: "Solving...",
    });

    const solutionMoves = await runSolverAsync(state.tiles, state.n);
    if (!solutionMoves || solutionMoves.length === 0) {
      dispatch({
        type: "SET_BUSY",
        busy: false,
        statusMessage: "Solver timed out. Try a few moves or New game.",
      });
      return;
    }

    // Play returned click sequence one move every 170ms with inputs locked
    let stepIdx = 0;
    playbackTimerRef.current = setInterval(() => {
      if (stepIdx >= solutionMoves.length) {
        clearPlayback();
        dispatch({ type: "SET_BUSY", busy: false });
        return;
      }
      const clickIdx = solutionMoves[stepIdx];
      stepIdx += 1;
      dispatch({
        type: "SLIDE",
        index: clickIdx,
        fromSolver: true,
        now: Date.now(),
      });
      if (stepIdx >= solutionMoves.length) {
        clearPlayback();
        dispatch({ type: "SET_BUSY", busy: false });
      }
    }, 170);
  }, [isAssessment, untimed, state.busy, state.won, state.n, state.tiles, runSolverAsync, clearPlayback]);

  const handleTimeout = useCallback(() => {
    dispatch({ type: "TIMEOUT" });
  }, []);

  return {
    state,
    bestMoves,
    startNewGame,
    slideAtIndex,
    handleArrowMove,
    undoMove,
    saveCurrentGame,
    loadSavedGame,
    solveAutomatically,
    handleTimeout,
  };
}
