"use client";

import { useReducer, useCallback, useEffect, useRef } from "react";
import {
  DEFAULT_TEST_DIFFICULTY,
  DOT_ANIMATION_DURATION_MS,
  POST_SOLVE_DELAY_MS,
  POST_TIMEOUT_DELAY_MS,
  SWAP_ANIMATION_DURATION_MS,
  normalizeDifficulty,
} from "../lib/config";
import {
  createSessionSalt,
  initialPipePuzzleState,
  pipePuzzleReducer,
} from "../lib/reducer";
import { calculatePipePuzzleSummary } from "../lib/scoring";

export function usePipePuzzleGame({
  initialMode = null,
  initialDifficulty = DEFAULT_TEST_DIFFICULTY,
  untimed = false,
  seedContext = "",
  onComplete = null,
} = {}) {
  const [state, dispatch] = useReducer(pipePuzzleReducer, initialPipePuzzleState);
  const transitionTimerRef = useRef(null);
  const completedNotifiedRef = useRef(false);

  const resolvedDifficulty = normalizeDifficulty(initialDifficulty);

  const clearTransitionTimer = useCallback(() => {
    if (transitionTimerRef.current) {
      clearTimeout(transitionTimerRef.current);
      transitionTimerRef.current = null;
    }
  }, []);

  // Optional auto-start if embedded inside an assessment or preview
  useEffect(() => {
    if (initialMode === "practice" || initialMode === "test") {
      dispatch({
        type: "START_MODE",
        mode: initialMode,
        difficulty: resolvedDifficulty,
        untimed,
        salt: createSessionSalt(`${seedContext}:${resolvedDifficulty}`),
      });
    }
    return () => clearTransitionTimer();
  }, [initialMode, resolvedDifficulty, untimed, seedContext, clearTransitionTimer]);

  // Advance automatically after dot animation / timeout banner
  useEffect(() => {
    clearTransitionTimer();

    if (state.phase === "solving") {
      const reducedMotion =
        typeof window !== "undefined" &&
        window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches;
      const delay = reducedMotion
        ? 300
        : SWAP_ANIMATION_DURATION_MS + DOT_ANIMATION_DURATION_MS + POST_SOLVE_DELAY_MS;
      transitionTimerRef.current = setTimeout(() => {
        dispatch({ type: "NEXT" });
      }, delay);
    } else if (state.phase === "timeout") {
      transitionTimerRef.current = setTimeout(() => {
        dispatch({ type: "NEXT" });
      }, POST_TIMEOUT_DELAY_MS);
    }

    return () => clearTransitionTimer();
  }, [state.phase, state.questionIndex, clearTransitionTimer]);

  // Notify parent assessment runner with standardized HireQuest scoring & metrics
  useEffect(() => {
    if (state.phase === "results" && typeof onComplete === "function" && !completedNotifiedRef.current) {
      completedNotifiedRef.current = true;
      const summary = calculatePipePuzzleSummary(state.questionResults);
      const timeSec = Math.max(1, Math.round(summary.totalTimeMs / 1000));
      onComplete({
        score: summary.score,
        rawScore: summary.score,
        normalizedScore: summary.score,
        accuracy: summary.accuracy,
        moves: summary.totalMoves,
        solvedCount: summary.solvedCount,
        totalQuestions: summary.totalQuestions,
        difficulty: state.difficulty,
        avgSolveTimeMs: summary.avgSolveTimeMs,
        timeSpent: timeSec,
        timeTaken: timeSec,
        questionResults: state.questionResults,
        status: "COMPLETED",
      });
    } else if (state.phase === "playing") {
      completedNotifiedRef.current = false;
    }
  }, [state.phase, state.questionResults, state.difficulty, onComplete]);

  const startMode = useCallback(
    (mode, difficultyOverride) => {
      clearTransitionTimer();
      const targetDiff = normalizeDifficulty(difficultyOverride ?? resolvedDifficulty);
      dispatch({
        type: "START_MODE",
        mode,
        difficulty: targetDiff,
        untimed,
        salt: createSessionSalt(`${seedContext}:${targetDiff}`),
      });
    },
    [clearTransitionTimer, resolvedDifficulty, untimed, seedContext]
  );

  const selectTile = useCallback((index) => {
    dispatch({ type: "SELECT", index, now: Date.now() });
  }, []);

  const swapTiles = useCallback((fromIndex, toIndex) => {
    dispatch({ type: "SWAP", fromIndex, toIndex, now: Date.now() });
  }, []);

  const undoMove = useCallback(() => {
    dispatch({ type: "UNDO" });
  }, []);

  const handleTimeout = useCallback(() => {
    dispatch({ type: "TIMEOUT" });
  }, []);

  const resetToStart = useCallback(() => {
    clearTransitionTimer();
    dispatch({ type: "RESET" });
  }, [clearTransitionTimer]);

  return {
    state,
    startMode,
    selectTile,
    swapTiles,
    undoMove,
    handleTimeout,
    resetToStart,
  };
}
