"use client";

import { DIFFICULTY_CONFIG, SUM_MERGE_DIFFICULTIES } from "../lib/config";

export default function DifficultyTabs({
  activeDifficulty,
  onSelectDifficulty,
  disabled = false,
}) {
  return (
    <div
      role="tablist"
      aria-label="Sum Merge Difficulty"
      className="flex items-center gap-1.5 overflow-x-auto no-scrollbar py-0.5"
    >
      {SUM_MERGE_DIFFICULTIES.map((key) => {
        const spec = DIFFICULTY_CONFIG[key];
        const isActive = activeDifficulty === key;
        return (
          <button
            key={key}
            role="tab"
            type="button"
            aria-selected={isActive}
            disabled={disabled}
            onClick={() => onSelectDifficulty?.(key)}
            className={`shrink-0 px-3 py-1.5 rounded-xl text-xs font-bold transition-colors cursor-pointer ${
              isActive
                ? "bg-[#2E5E4B] text-white shadow-2xs"
                : "bg-white text-slate-600 border border-slate-200 hover:border-slate-300 hover:text-slate-900"
            }`}
          >
            {spec.label}{" "}
            <span className={isActive ? "text-emerald-100 font-semibold" : "text-slate-400 font-medium"}>
              ({spec.size}×{spec.size})
            </span>
          </button>
        );
      })}
    </div>
  );
}
