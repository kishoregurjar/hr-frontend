"use client";

import Link from "next/link";
import { Trophy, RotateCcw, ArrowLeft, CheckCircle2, XCircle, Clock } from "lucide-react";
import { Button } from "@/components/ui/button";
import { DIFFICULTY_META } from "../lib/config";
import { calculatePipePuzzleSummary } from "../lib/scoring";

export default function ResultScreen({
  mode,
  difficulty = "medium",
  questionResults,
  onRetry,
  onBackToMenu,
  backHref = "/",
}) {
  const summary = calculatePipePuzzleSummary(questionResults);
  const { score, accuracy, solvedCount, totalQuestions, avgSolveTimeMs } = summary;
  const avgSolveTimeSec = solvedCount > 0 ? (avgSolveTimeMs / 1000).toFixed(1) : "—";
  const diffLabel = DIFFICULTY_META[difficulty]?.label || "Medium";

  return (
    <div className="w-full max-w-2xl mx-auto">
      <div className="rounded-3xl bg-white border border-slate-200/90 shadow-sm p-6 sm:p-8 space-y-6">
        {/* Header */}
        <div className="flex flex-col items-center text-center space-y-3">
          <div className="h-14 w-14 rounded-2xl bg-blue-50 border border-blue-100 text-blue-600 flex items-center justify-center">
            <Trophy className="h-7 w-7" />
          </div>
          <div className="space-y-1">
            <span className="text-[11px] font-bold uppercase tracking-widest text-blue-600">
              {mode === "test" ? `${diffLabel} Assessment Complete` : "Practice Complete"}
            </span>
            <h1 className="text-2xl sm:text-3xl font-black text-slate-900">
              Pipe Puzzle Results
            </h1>
          </div>
        </div>

        {/* Summary Metrics */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 sm:gap-3">
          <div className="rounded-2xl bg-indigo-50/80 border border-indigo-100 p-3.5 text-center">
            <p className="text-xl sm:text-2xl font-black text-indigo-700 tabular-nums">
              {score}%
            </p>
            <p className="text-[11px] font-semibold text-slate-600">Score</p>
          </div>
          <div className="rounded-2xl bg-blue-50/70 border border-blue-100 p-3.5 text-center">
            <p className="text-xl sm:text-2xl font-black text-blue-600 tabular-nums">
              {solvedCount}/{totalQuestions}
            </p>
            <p className="text-[11px] font-semibold text-slate-600">Solved</p>
          </div>
          <div className="rounded-2xl bg-slate-50 border border-slate-200/80 p-3.5 text-center">
            <p className="text-xl sm:text-2xl font-black text-slate-900 tabular-nums">
              {accuracy}%
            </p>
            <p className="text-[11px] font-semibold text-slate-600">Accuracy</p>
          </div>
          <div className="rounded-2xl bg-emerald-50/70 border border-emerald-100 p-3.5 text-center">
            <p className="text-xl sm:text-2xl font-black text-emerald-700 tabular-nums">
              {avgSolveTimeSec === "—" ? "—" : `${avgSolveTimeSec}s`}
            </p>
            <p className="text-[11px] font-semibold text-slate-600">Avg. Solve</p>
          </div>
        </div>

        {/* Per-Question Result List */}
        <div className="rounded-2xl border border-slate-200/80 divide-y divide-slate-100 overflow-hidden">
          {questionResults.map((res) => (
            <div
              key={res.questionNumber}
              className="px-4 py-3 flex items-center justify-between gap-3 text-xs bg-white"
            >
              <div className="flex items-center gap-2.5">
                {res.solved ? (
                  <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
                ) : (
                  <XCircle className="h-4 w-4 text-rose-500 shrink-0" />
                )}
                <div>
                  <p className="font-bold text-slate-900">
                    Question {res.questionNumber}{" "}
                    <span className="text-slate-400 font-medium">
                      ({res.gridSize}×{res.gridSize})
                    </span>
                  </p>
                  <p className="text-[11px] text-slate-500">
                    {res.moves} {res.moves === 1 ? "swap" : "swaps"}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-3">
                <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-slate-500 tabular-nums">
                  <Clock className="h-3.5 w-3.5 text-slate-400" />
                  {(res.timeSpentMs / 1000).toFixed(1)}s
                </span>
                <span
                  className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${
                    res.solved
                      ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                      : "bg-rose-50 text-rose-700 border-rose-200"
                  }`}
                >
                  {res.solved ? "Solved" : "Time up"}
                </span>
              </div>
            </div>
          ))}
        </div>

        {/* Actions */}
        <div className="flex flex-col sm:flex-row items-center gap-3 pt-1">
          <Button
            type="button"
            onClick={onRetry}
            className="w-full sm:flex-1 h-10 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs gap-1.5 cursor-pointer"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Retry {mode === "test" ? "Test" : "Practice"}
          </Button>
          <Button
            type="button"
            variant="outline"
            onClick={onBackToMenu}
            className="w-full sm:flex-1 h-10 rounded-xl border-slate-300 font-bold text-xs gap-1.5 cursor-pointer"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Change Mode
          </Button>
          <Link
            href={backHref}
            className="text-xs font-bold text-slate-500 hover:text-blue-600 px-3 py-2"
          >
            Exit
          </Link>
        </div>
      </div>
    </div>
  );
}
