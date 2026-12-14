"use client";

import { useEffect, useState } from "react";

/**
 * Top time-elapsed progress bar inside the assessment card.
 * Isolated from Board so frame updates never re-render tiles.
 */
export default function ProgressBar({
  questionStartedAt,
  timeLimitSeconds,
  isActive,
  isPaused = false,
  staticProgress = null,
}) {
  const [progress, setProgress] = useState(
    typeof staticProgress === "number" ? Math.min(1, Math.max(0, staticProgress)) : 0
  );

  useEffect(() => {
    if (typeof staticProgress === "number") {
      setProgress(Math.min(1, Math.max(0, staticProgress)));
      return undefined;
    }

    if (!questionStartedAt || !timeLimitSeconds) {
      setProgress(0);
      return undefined;
    }

    const totalMs = timeLimitSeconds * 1000;
    let rafId = null;

    const update = () => {
      const elapsed = Math.max(0, Date.now() - questionStartedAt);
      const ratio = Math.min(1, elapsed / totalMs);
      setProgress(ratio);
      if (isActive && !isPaused && ratio < 1) {
        rafId = window.requestAnimationFrame(update);
      }
    };

    if (isActive && !isPaused) {
      rafId = window.requestAnimationFrame(update);
    }

    return () => {
      if (rafId !== null) {
        window.cancelAnimationFrame(rafId);
      }
    };
  }, [questionStartedAt, timeLimitSeconds, isActive, isPaused, staticProgress]);

  return (
    <div
      role="progressbar"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(progress * 100)}
      className="w-full h-[3px] bg-slate-300/80 rounded-full overflow-hidden"
    >
      <div
        className="h-full bg-[#2F3A48] origin-left will-change-transform"
        style={{ transform: `scaleX(${progress})` }}
      />
    </div>
  );
}
