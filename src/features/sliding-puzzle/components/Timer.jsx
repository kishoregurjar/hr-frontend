"use client";

import { useEffect, useRef, useState } from "react";
import { formatTimeMs } from "../lib/reducer";

/**
 * Isolated timestamp-based timer so ticks never re-render the Board or Tiles.
 */
export default function Timer({
  isAssessment = false,
  untimed = false,
  started,
  won,
  elapsed,
  timerStartedAt,
  questionStartedAt,
  timeLimitSeconds = 45,
  phase = "playing",
  onTimeout,
}) {
  const [displayMs, setDisplayMs] = useState(
    isAssessment ? timeLimitSeconds * 1000 : elapsed
  );
  const timeoutFiredRef = useRef(false);

  useEffect(() => {
    timeoutFiredRef.current = false;
  }, [questionStartedAt, timeLimitSeconds]);

  useEffect(() => {
    if (untimed) return undefined;

    if (isAssessment) {
      if (phase !== "playing" || !questionStartedAt) return undefined;
      const deadlineMs = questionStartedAt + timeLimitSeconds * 1000;

      const update = () => {
        const remainingMs = Math.max(0, deadlineMs - Date.now());
        setDisplayMs(remainingMs);
        if (remainingMs <= 0 && !timeoutFiredRef.current) {
          timeoutFiredRef.current = true;
          onTimeout?.();
        }
      };

      update();
      const id = setInterval(update, 200);
      return () => clearInterval(id);
    }

    if (!started || won || !timerStartedAt) {
      setDisplayMs(elapsed);
      return undefined;
    }

    const updateUp = () => {
      setDisplayMs(elapsed + Math.max(0, Date.now() - timerStartedAt));
    };

    updateUp();
    const id = setInterval(updateUp, 250);
    return () => clearInterval(id);
  }, [
    isAssessment,
    untimed,
    phase,
    questionStartedAt,
    timeLimitSeconds,
    started,
    won,
    elapsed,
    timerStartedAt,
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
    const secs = Math.ceil(displayMs / 1000);
    const isWarning = secs <= 10 && phase === "playing";
    return (
      <span
        aria-live="off"
        className={`font-mono text-sm sm:text-base font-bold tabular-nums ${
          isWarning ? "text-rose-600 animate-pulse" : "text-slate-700"
        }`}
      >
        {formatTimeMs(secs * 1000)}
      </span>
    );
  }

  return (
    <span className="font-mono text-sm sm:text-base font-bold tabular-nums">
      {formatTimeMs(displayMs)}
    </span>
  );
}
