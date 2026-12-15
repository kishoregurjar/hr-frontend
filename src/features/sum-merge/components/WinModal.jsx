"use client";

import { Trophy, RotateCcw, ArrowRight, ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";

function formatElapsed(ms) {
  const secs = Math.max(0, Math.round(ms / 1000));
  const m = Math.floor(secs / 60);
  const s = secs % 60;
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

export default function WinModal({
  open,
  mode,
  levelNumber,
  targetTotal,
  elapsedMs,
  moves,
  hintsUsed,
  undosUsed,
  onNextLevel,
  onReplay,
  onBack,
}) {
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 backdrop-blur-xs p-4">
      <div className="w-full max-w-sm rounded-3xl bg-white border border-slate-200 shadow-2xl p-6 space-y-5 text-center">
        <div className="mx-auto h-14 w-14 rounded-2xl bg-emerald-50 border border-emerald-100 text-[#2E5E4B] flex items-center justify-center">
          <Trophy className="h-7 w-7" />
        </div>

        <div className="space-y-1">
          <p className="text-[11px] font-extrabold uppercase tracking-widest text-[#2E5E4B]">
            {mode === "daily"
              ? "Daily Puzzle Complete"
              : mode === "unlimited"
              ? "Board Cleared"
              : `Level ${String(levelNumber).padStart(2, "0")} Cleared`}
          </p>
          <h2 className="text-2xl font-black text-slate-900">
            Sum {targetTotal} Reached!
          </h2>
        </div>

        <div className="grid grid-cols-2 gap-2.5 text-left">
          <div className="rounded-xl bg-slate-50 border border-slate-200/80 p-3">
            <p className="text-[11px] font-semibold text-slate-500">Time</p>
            <p className="text-lg font-black text-slate-900 tabular-nums">
              {formatElapsed(elapsedMs)}
            </p>
          </div>
          <div className="rounded-xl bg-slate-50 border border-slate-200/80 p-3">
            <p className="text-[11px] font-semibold text-slate-500">Merges</p>
            <p className="text-lg font-black text-slate-900 tabular-nums">{moves}</p>
          </div>
          <div className="rounded-xl bg-slate-50 border border-slate-200/80 p-3">
            <p className="text-[11px] font-semibold text-slate-500">Hints Used</p>
            <p className="text-lg font-black text-slate-900 tabular-nums">{hintsUsed}</p>
          </div>
          <div className="rounded-xl bg-slate-50 border border-slate-200/80 p-3">
            <p className="text-[11px] font-semibold text-slate-500">Undos Used</p>
            <p className="text-lg font-black text-slate-900 tabular-nums">{undosUsed}</p>
          </div>
        </div>

        <div className="flex flex-col gap-2">
          {mode !== "daily" && (
            <Button
              type="button"
              onClick={onNextLevel}
              className="w-full h-10 rounded-xl bg-[#2E5E4B] hover:bg-[#254D3D] text-white font-bold text-xs gap-1.5 cursor-pointer"
            >
              <span>{mode === "unlimited" ? "Next Random Board" : "Next Level"}</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Button>
          )}
          <div className="grid grid-cols-2 gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={onReplay}
              className="h-9 rounded-xl text-xs font-bold gap-1.5 cursor-pointer"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>Replay</span>
            </Button>
            <Button
              type="button"
              variant="outline"
              onClick={onBack}
              className="h-9 rounded-xl text-xs font-bold gap-1.5 cursor-pointer"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>Back</span>
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
