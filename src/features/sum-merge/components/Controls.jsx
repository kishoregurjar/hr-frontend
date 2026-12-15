"use client";

import { useState } from "react";
import { Undo2, Sparkles, RotateCcw } from "lucide-react";
import { RESTART_CONFIRM_MOVES_THRESHOLD } from "../lib/config";

export default function Controls({
  canUndo,
  moves = 0,
  isPlaying,
  showHint = true,
  showSaveNote = false,
  onUndo,
  onHint,
  onRestart,
}) {
  const [confirmingRestart, setConfirmingRestart] = useState(false);

  const handleRestartClick = () => {
    if (moves > RESTART_CONFIRM_MOVES_THRESHOLD && !confirmingRestart) {
      setConfirmingRestart(true);
      return;
    }
    setConfirmingRestart(false);
    onRestart?.();
  };

  return (
    <div className="w-full flex flex-wrap items-center justify-between gap-2 pt-1">
      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={onUndo}
          disabled={!canUndo || !isPlaying}
          className="inline-flex items-center gap-1.5 rounded-xl bg-white border border-slate-200 px-3 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50 hover:border-slate-300 disabled:opacity-45 disabled:pointer-events-none cursor-pointer shadow-2xs transition-colors"
        >
          <Undo2 className="h-3.5 w-3.5" />
          <span>Undo</span>
        </button>

        {showHint && (
          <button
            type="button"
            onClick={onHint}
            disabled={!isPlaying}
            className="inline-flex items-center gap-1.5 rounded-xl bg-white border border-slate-200 px-3 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50 hover:border-slate-300 disabled:opacity-45 disabled:pointer-events-none cursor-pointer shadow-2xs transition-colors"
          >
            <Sparkles className="h-3.5 w-3.5 text-amber-500" />
            <span>Hint</span>
          </button>
        )}

        {!confirmingRestart ? (
          <button
            type="button"
            onClick={handleRestartClick}
            className="inline-flex items-center gap-1.5 rounded-xl bg-white border border-slate-200 px-3 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50 hover:border-slate-300 cursor-pointer shadow-2xs transition-colors"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>Restart</span>
          </button>
        ) : (
          <div className="inline-flex items-center gap-1.5 rounded-xl bg-amber-50 border border-amber-200 px-2.5 py-1.5 text-xs">
            <span className="font-semibold text-amber-900">Restart?</span>
            <button
              type="button"
              onClick={handleRestartClick}
              className="rounded-lg bg-amber-600 text-white px-2 py-0.5 font-bold hover:bg-amber-700 cursor-pointer"
            >
              Yes
            </button>
            <button
              type="button"
              onClick={() => setConfirmingRestart(false)}
              className="rounded-lg bg-white border border-slate-200 text-slate-600 px-2 py-0.5 font-semibold hover:bg-slate-50 cursor-pointer"
            >
              No
            </button>
          </div>
        )}
      </div>

      {showSaveNote && (
        <span className="text-[11px] font-medium text-slate-400">
          Progress saves automatically
        </span>
      )}
    </div>
  );
}
