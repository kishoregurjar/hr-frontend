"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowLeft, Undo2, CheckCircle2, AlertCircle, HelpCircle } from "lucide-react";
import HowToPlayModal from "@/features/assessment/components/games/shared/HowToPlayModal";
import { GAME_RULES } from "@/features/assessment/components/games/shared/gameRules";
import { usePipePuzzleGame } from "../hooks/usePipePuzzleGame";
import { DIFFICULTY_META, normalizeDifficulty } from "../lib/config";
import Board from "./Board";
import Timer from "./Timer";
import ProgressBar from "./ProgressBar";
import StartScreen from "./StartScreen";
import ResultScreen from "./ResultScreen";

export default function PipePuzzleGame({
  initialMode = null,
  config = null,
  onComplete = null,
  backHref = "/",
}) {
  const [showHelp, setShowHelp] = useState(false);

  const isEmbedded = Boolean(config);
  const isPreviewSandbox = Boolean(config?.isSandbox || config?.isPreview);
  const resolvedDifficulty = normalizeDifficulty(config?.difficulty);
  const resolvedInitialMode =
    initialMode ||
    (isEmbedded ? "test" : null);
  const seedContext = config?.assessmentId || config?.attemptId || config?.sectionId || "";

  const {
    state,
    startMode,
    selectTile,
    swapTiles,
    undoMove,
    handleTimeout,
    resetToStart,
  } = usePipePuzzleGame({
    initialMode: resolvedInitialMode,
    initialDifficulty: resolvedDifficulty,
    untimed: isPreviewSandbox,
    seedContext,
    onComplete,
  });

  const totalQuestions = state.levels.length;
  const currentNumber = state.questionIndex + 1;
  const diffLabel = DIFFICULTY_META[state.difficulty]?.label || "Medium";
  const modeLabel = isPreviewSandbox
    ? `${diffLabel} Preview`
    : state.mode === "test"
    ? `${diffLabel} Test`
    : "Practice";
  const timeLimitSeconds = state.levelConfig?.timeLimitSeconds || 22;
  const instructionText =
    state.levelConfig?.instruction ||
    "Swap the tiles to connect the start and end of the pipe (tiles never rotate).";

  return (
    <div
      className={
        isEmbedded
          ? "w-full text-slate-800 flex flex-col items-center justify-center py-0 px-1"
          : "min-h-screen w-full bg-[#EBEEF1] text-slate-800 flex flex-col items-center justify-center px-3 py-5 sm:p-6"
      }
    >
      {state.phase === "start" && (
        <StartScreen
          onStartMode={startMode}
          initialDifficulty={resolvedDifficulty}
          backHref={backHref}
        />
      )}

      {(state.phase === "playing" ||
        state.phase === "solving" ||
        state.phase === "timeout") && (
        <div
          className={`w-full mx-auto ${
            isEmbedded ? "max-w-[460px] space-y-2" : "max-w-[540px] space-y-3"
          }`}
        >
          {/* Minimal Top Navigation Bar matching HireQuest */}
          <div className="flex items-center justify-between px-1 gap-2">
            <div className="flex items-center gap-2">
              {!isEmbedded ? (
                <button
                  type="button"
                  onClick={resetToStart}
                  className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-600 hover:text-slate-900 cursor-pointer transition-colors"
                >
                  <ArrowLeft className="h-3.5 w-3.5" />
                  <span>Exit</span>
                </button>
              ) : (
                <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  Pipe Puzzle
                </span>
              )}

              {!isPreviewSandbox && (
                <button
                  type="button"
                  onClick={() => setShowHelp(true)}
                  className="inline-flex items-center gap-1 rounded-full bg-white hover:bg-slate-50 border border-slate-200 px-2.5 py-1 text-[11px] font-bold text-slate-700 shadow-2xs cursor-pointer transition-colors"
                >
                  <HelpCircle className="h-3.5 w-3.5 text-indigo-600" />
                  <span>How to play</span>
                </button>
              )}
            </div>

            <div className="flex items-center gap-3">
              <span className="text-[11px] font-semibold text-slate-500 tabular-nums">
                Swaps: <strong className="text-slate-800">{state.moves}</strong>
              </span>
              <button
                type="button"
                onClick={undoMove}
                disabled={state.phase !== "playing" || state.history.length === 0}
                className="inline-flex items-center gap-1 text-xs font-bold text-slate-600 hover:text-blue-600 disabled:opacity-40 disabled:pointer-events-none cursor-pointer transition-colors"
              >
                <Undo2 className="h-3.5 w-3.5" />
                <span>Undo</span>
              </button>
            </div>
          </div>

          {/* MindmetriQ-Inspired Centered Assessment Card */}
          <div className="rounded-2xl bg-[#F4F6F8] border border-slate-200/90 shadow-sm overflow-hidden">
            {/* Header Zone: ProgressBar + 1 of 3 | Mode | Countdown */}
            <div className={isEmbedded ? "px-3.5 sm:px-5 pt-3 pb-1.5 space-y-2" : "px-4 sm:px-6 pt-4 pb-2.5 space-y-3"}>
              <ProgressBar
                questionStartedAt={state.questionStartedAt}
                timeLimitSeconds={timeLimitSeconds}
                isActive={state.phase === "playing"}
                isPaused={state.phase !== "playing"}
                staticProgress={
                  state.untimed ? currentNumber / Math.max(1, totalQuestions) : null
                }
              />

              <div className="grid grid-cols-3 items-center">
                <div className="text-left text-sm sm:text-base font-medium text-slate-700 tabular-nums">
                  <span className="font-bold text-slate-900">{currentNumber}</span>{" "}
                  <span className="text-slate-400 text-xs sm:text-sm">
                    of {totalQuestions}
                  </span>
                </div>

                <div className="text-center text-xs sm:text-sm font-semibold text-slate-700">
                  {modeLabel}
                </div>

                <div className="text-right">
                  {state.untimed ? (
                    <span className="text-[11px] sm:text-xs font-semibold text-slate-400 uppercase tracking-wider">
                      Untimed
                    </span>
                  ) : (
                    <Timer
                      questionStartedAt={state.questionStartedAt}
                      timeLimitSeconds={timeLimitSeconds}
                      isActive={state.phase === "playing"}
                      onTimeout={handleTimeout}
                    />
                  )}
                </div>
              </div>
            </div>

            {/* Concise 1-line inline instruction across Practice, Assessment & Preview */}
            <div className="px-3.5 sm:px-5 pb-1 text-center">
              <p className="text-[11px] sm:text-xs text-slate-500 font-medium truncate">
                {instructionText}
              </p>
            </div>

            {/* Main Board Area */}
            <div
              className={`flex flex-col items-center justify-center relative ${
                isEmbedded ? "px-2.5 sm:px-5 py-2 sm:py-3" : "px-2.5 sm:px-6 py-3.5 sm:py-5"
              }`}
            >
              <Board
                grid={state.grid}
                gridSize={state.gridSize}
                selectedIndex={state.selectedIndex}
                solvedPath={state.solvedPath}
                phase={state.phase}
                compact={isEmbedded}
                onSelectTile={selectTile}
                onSwapTiles={swapTiles}
              />

              {/* Brief status feedback pill */}
              {state.phase === "solving" && (
                <div className="mt-2.5 inline-flex items-center gap-1.5 rounded-full bg-emerald-50 border border-emerald-200 px-3 py-1 text-xs font-bold text-emerald-700">
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  Connected! Loading next...
                </div>
              )}
              {state.phase === "timeout" && (
                <div className="mt-2.5 inline-flex items-center gap-1.5 rounded-full bg-rose-50 border border-rose-200 px-3 py-1 text-xs font-bold text-rose-700">
                  <AlertCircle className="h-3.5 w-3.5" />
                  Time up! Moving to next...
                </div>
              )}
            </div>

            {/* Bottom Subtle Footer Divider */}
            <div
              className={`border-t border-slate-200/80 flex items-center justify-between text-[11px] text-slate-400 ${
                isEmbedded ? "px-3.5 sm:px-5 py-2" : "px-4 sm:px-6 py-3"
              }`}
            >
              <span>
                {state.gridSize}×{state.gridSize} Grid
              </span>
              {isEmbedded ? (
                <span>HireQuest Cognitive Suite</span>
              ) : (
                <Link href={backHref} className="hover:text-slate-600 transition-colors">
                  HireQuest Cognitive Suite
                </Link>
              )}
            </div>
          </div>
        </div>
      )}

      {state.phase === "results" && (
        <ResultScreen
          mode={state.mode}
          difficulty={state.difficulty}
          questionResults={state.questionResults}
          onRetry={() => startMode(state.mode, state.difficulty)}
          onBackToMenu={resetToStart}
          backHref={backHref}
        />
      )}

      <HowToPlayModal
        isOpen={showHelp}
        onClose={() => setShowHelp(false)}
        rules={GAME_RULES.pipe}
      />
    </div>
  );
}
