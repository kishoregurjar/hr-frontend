"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowLeft, Play, Timer, Sparkles, CheckCircle2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  PIPE_DIFFICULTIES,
  DIFFICULTY_META,
  DEFAULT_TEST_DIFFICULTY,
  PRACTICE_COUNT,
  DEFAULT_PRACTICE_TIME_LIMIT_SECONDS,
} from "../lib/config";

export default function StartScreen({
  onStartMode,
  initialDifficulty = DEFAULT_TEST_DIFFICULTY,
  backHref = "/",
}) {
  const [selectedDifficulty, setSelectedDifficulty] = useState(initialDifficulty);
  const diffMeta = DIFFICULTY_META[selectedDifficulty] || DIFFICULTY_META.medium;

  return (
    <div className="w-full max-w-2xl mx-auto">
      <div className="rounded-3xl bg-white border border-slate-200/90 shadow-sm p-6 sm:p-8 space-y-6">
        {/* Top Row */}
        <div className="flex items-center justify-between gap-3">
          <Link
            href={backHref}
            className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-600 hover:text-blue-600 transition-colors"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>Back to HireQuest</span>
          </Link>
          <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-blue-600 bg-blue-50 border border-blue-100 px-3 py-1 rounded-full">
            <Sparkles className="h-3.5 w-3.5" />
            Logical Reasoning
          </span>
        </div>

        {/* Title & Summary */}
        <div className="space-y-2">
          <h1 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight">
            Pipe Puzzle
          </h1>
          <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
            Swap the movable pipe tiles on the grid to build one continuous channel from the dark navy Start tile to the End tile before the countdown runs out.
          </p>
        </div>

        {/* Concise Visual Rules */}
        <div className="rounded-2xl bg-slate-50 border border-slate-200/80 p-4 sm:p-5 space-y-2.5">
          <p className="text-xs font-extrabold uppercase tracking-wider text-slate-500">
            How to Play
          </p>
          <ul className="space-y-2 text-xs sm:text-sm text-slate-700">
            <li className="flex items-start gap-2">
              <CheckCircle2 className="h-4 w-4 text-blue-600 shrink-0 mt-0.5" />
              <span>
                <strong>Tap or drag</strong> any blue-grey pipe tile to swap it with another movable tile.
              </span>
            </li>
            <li className="flex items-start gap-2">
              <CheckCircle2 className="h-4 w-4 text-blue-600 shrink-0 mt-0.5" />
              <span>
                Tiles <strong>never rotate</strong> — match their existing straight or corner openings.
              </span>
            </li>
            <li className="flex items-start gap-2">
              <CheckCircle2 className="h-4 w-4 text-blue-600 shrink-0 mt-0.5" />
              <span>
                Dark navy Start/End tiles and light-grey empty tiles are fixed and cannot be moved.
              </span>
            </li>
          </ul>
        </div>

        {/* Mode Selection Cards */}
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="rounded-2xl border border-slate-200 bg-white p-5 flex flex-col justify-between space-y-4 hover:border-blue-300 transition-colors">
            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <h2 className="text-base font-extrabold text-slate-900">Practice Mode</h2>
                <span className="text-[11px] font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-full">
                  Warm-up
                </span>
              </div>
              <p className="text-xs text-slate-600 leading-relaxed">
                {PRACTICE_COUNT} progressive puzzles (5×5 to 6×6) with {DEFAULT_PRACTICE_TIME_LIMIT_SECONDS}s per puzzle.
              </p>
            </div>
            <Button
              type="button"
              variant="outline"
              onClick={() => onStartMode("practice", selectedDifficulty)}
              className="w-full h-10 rounded-xl font-bold text-xs border-slate-300 hover:border-blue-500 hover:text-blue-600 cursor-pointer gap-1.5"
            >
              <Play className="h-3.5 w-3.5" />
              Start Practice ({PRACTICE_COUNT} Questions)
            </Button>
          </div>

          <div className="rounded-2xl border-2 border-blue-600 bg-blue-50/40 p-5 flex flex-col justify-between space-y-4 shadow-xs">
            <div className="space-y-2.5">
              <div className="flex items-center justify-between">
                <h2 className="text-base font-extrabold text-slate-900">Test Mode</h2>
                <span className="inline-flex items-center gap-1 text-[11px] font-bold text-blue-700 bg-blue-100 px-2 py-0.5 rounded-full">
                  <Timer className="h-3 w-3" />
                  {diffMeta.timePerQuestion}s / Q
                </span>
              </div>

              {/* 3-Level Difficulty Selector */}
              <div className="grid grid-cols-3 gap-1 rounded-xl bg-white/90 border border-blue-200/80 p-1">
                {PIPE_DIFFICULTIES.map((diffKey) => {
                  const meta = DIFFICULTY_META[diffKey];
                  const isActive = selectedDifficulty === diffKey;
                  return (
                    <button
                      key={diffKey}
                      type="button"
                      onClick={() => setSelectedDifficulty(diffKey)}
                      className={`py-1.5 rounded-lg text-[11px] font-bold transition-colors cursor-pointer ${
                        isActive
                          ? "bg-blue-600 text-white shadow-2xs"
                          : "text-slate-600 hover:text-slate-900 hover:bg-slate-100/70"
                      }`}
                    >
                      {meta.label}
                    </button>
                  );
                })}
              </div>

              <p className="text-xs text-slate-600 leading-relaxed">
                {diffMeta.questionCount} shuffled timed puzzles ({diffMeta.gridSummary}) with fresh layouts each round.
              </p>
            </div>
            <Button
              type="button"
              onClick={() => onStartMode("test", selectedDifficulty)}
              className="w-full h-10 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs shadow-sm cursor-pointer gap-1.5"
            >
              <Play className="h-3.5 w-3.5" />
              Start {diffMeta.label} Test ({diffMeta.questionCount} Qs)
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
