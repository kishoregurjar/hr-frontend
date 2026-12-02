"use client";

import { useState, useEffect, useRef, useCallback } from "react";

/**
 * Tracks elapsed game time without forcing 100fps React re-renders during gameplay.
 * Commits final elapsed time into React state when stopped or reset.
 */
export const useGameTimer = () => {
  const [time, setTime] = useState(0);
  const startTimestampRef = useRef(null);
  const accumulatedRef = useRef(0);
  const isMountedRef = useRef(true);

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
    };
  }, []);

  const getTime = useCallback(() => {
    if (startTimestampRef.current !== null) {
      return accumulatedRef.current + (Date.now() - startTimestampRef.current);
    }
    return accumulatedRef.current;
  }, []);

  const startTimer = useCallback(() => {
    if (startTimestampRef.current === null) {
      startTimestampRef.current = Date.now();
    }
  }, []);

  const stopTimer = useCallback(() => {
    if (startTimestampRef.current !== null) {
      accumulatedRef.current += Date.now() - startTimestampRef.current;
      startTimestampRef.current = null;
    }
    if (isMountedRef.current) {
      setTime(accumulatedRef.current);
    }
  }, []);

  const resetTimer = useCallback(() => {
    startTimestampRef.current = null;
    accumulatedRef.current = 0;
    if (isMountedRef.current) {
      setTime(0);
    }
  }, []);

  const minutes = Math.floor(time / 60000);
  const seconds = Math.floor((time % 60000) / 1000);
  const milliseconds = Math.floor((time % 1000) / 10);
  const formatted = `${minutes > 0 ? `${minutes}:` : ""}${seconds
    .toString()
    .padStart(2, "0")}.${milliseconds.toString().padStart(2, "0")}`;

  return {
    time,
    minutes,
    seconds,
    milliseconds,
    formatted,
    startTimer,
    stopTimer,
    resetTimer,
    getTime,
  };
};

export default useGameTimer;
