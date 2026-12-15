"use client";

import { useEffect, useRef, useState } from "react";

function formatMmSs(totalSeconds) {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}

/**
 * Isolated timestamp-based timer/stopwatch so ticks never re-render the Board.
 * - Standalone mode: counts UP (mm:ss), starts on first move (configurable), pauses on hide
 * - Assessment mode: counts DOWN (seconds), warns in last 10s, calls onTimeout at 0
 */
export default function Stopwatch({
  isAssessment = false,
  untimed = false,
  timerRunning,
  timerStartedAt,
  elapsedMs = 0,
  questionStartedAt,
  timeLimitSeconds = 60,
  phase = "playing",
  onTimeout,
}) {
  const [displaySeconds, setDisplaySeconds] = useState(
    isAssessment ? timeLimitSeconds : Math.floor(elapsedMs / 1000)
  );
  const timeoutFiredRef = useRef(false);

  useEffect(() => {
    timeoutFiredRef.current = false;
  }, [questionStartedAt, timeLimitSeconds]);

  useEffect(() => {
    if (untimed) return undefined;

    if (isAssessment) {
      if (phase !== "playing" || !questionStartedAt) {
        return undefined;
      }

      const deadlineMs = questionStartedAt + timeLimitSeconds * 1000;
      const updateCountdown = () => {
        const remainingMs = Math.max(0, deadlineMs - Date.now());
        const nextSec = Math.ceil(remainingMs / 1000);
        setDisplaySeconds((prev) => (prev === nextSec ? prev : nextSec));

        if (remainingMs <= 0 && !timeoutFiredRef.current) {
          timeoutFiredRef.current = true;
          onTimeout?.();
        }
      };

      updateCountdown();
      const id = setInterval(updateCountdown, 200);
      return () => clearInterval(id);
    }

    const computeElapsedSec = () => {
      const runningExtra =
        timerRunning && timerStartedAt ? Math.max(0, Date.now() - timerStartedAt) : 0;
      return Math.floor((elapsedMs + runningExtra) / 1000);
    };

    setDisplaySeconds(computeElapsedSec());
    if (!timerRunning) return undefined;

    const id = setInterval(() => {
      const next = computeElapsedSec();
      setDisplaySeconds((prev) => (prev === next ? prev : next));
    }, 250);

    return () => clearInterval(id);
  }, [
    isAssessment,
    untimed,
    phase,
    questionStartedAt,
    timeLimitSeconds,
    timerRunning,
    timerStartedAt,
    elapsedMs,
    onTimeout,
  ]);

  if (untimed) {
    return (
      <span className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">
        Untimed
      </span>
    );
  }

  if (isAssessment) {
    const isLow = displaySeconds <= 10 && phase === "playing";
    return (
      <span
        aria-live="off"
        className={`font-mono text-sm sm:text-base font-bold tabular-nums ${
          isLow ? "text-rose-600 animate-pulse" : "text-slate-700"
        }`}
      >
        {formatMmSs(displaySeconds)}
      </span>
    );
  }

  return (
    <span className="font-mono text-xs sm:text-sm font-bold text-slate-700 tabular-nums">
      {formatMmSs(displaySeconds)}
    </span>
  );
}
