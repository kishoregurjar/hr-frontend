"use client";

import { useEffect, useState, useRef } from "react";

/**
 * Isolated countdown timer driven by Date.now() timestamps so:
 * - Ticks never re-render the Board or Tile components
 * - Countdown stays accurate even if browser tab is backgrounded/throttled
 */
export default function Timer({
  questionStartedAt,
  timeLimitSeconds,
  isActive,
  onTimeout,
}) {
  const [secondsLeft, setSecondsLeft] = useState(timeLimitSeconds);
  const timeoutFiredRef = useRef(false);

  useEffect(() => {
    timeoutFiredRef.current = false;
    setSecondsLeft(timeLimitSeconds);

    if (!isActive || !questionStartedAt) {
      return undefined;
    }

    const deadlineMs = questionStartedAt + timeLimitSeconds * 1000;

    const updateTick = () => {
      const remainingMs = Math.max(0, deadlineMs - Date.now());
      const nextSeconds = Math.ceil(remainingMs / 1000);
      setSecondsLeft((prev) => (prev === nextSeconds ? prev : nextSeconds));

      if (remainingMs <= 0 && !timeoutFiredRef.current) {
        timeoutFiredRef.current = true;
        onTimeout?.();
      }
    };

    updateTick();
    const intervalId = setInterval(updateTick, 150);

    const handleVisibility = () => {
      if (document.visibilityState === "visible") {
        updateTick();
      }
    };
    document.addEventListener("visibilitychange", handleVisibility);

    return () => {
      clearInterval(intervalId);
      document.removeEventListener("visibilitychange", handleVisibility);
    };
  }, [questionStartedAt, timeLimitSeconds, isActive, onTimeout]);

  const isWarning = secondsLeft <= 5 && isActive;

  return (
    <span
      aria-live="polite"
      className={`text-lg sm:text-xl font-semibold tabular-nums transition-colors ${
        isWarning ? "text-rose-600 font-bold" : "text-slate-600"
      }`}
    >
      {secondsLeft}
    </span>
  );
}
