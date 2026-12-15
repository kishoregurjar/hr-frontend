"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Undo2,
  Sparkles,
  RotateCcw,
  Save,
  FolderOpen,
  HelpCircle,
  CheckCircle2,
  AlertCircle,
} from "lucide-react";
import HowToPlayModal from "@/features/assessment/components/games/shared/HowToPlayModal";
import { GAME_RULES } from "@/features/assessment/components/games/shared/gameRules";
import {
  GAME_TITLE,
  sizeToDifficultyPreset,
} from "../lib/config";
import { SUPPORTED_SIZES } from "../lib/engine";
import { useSlidingPuzzleGame } from "../hooks/useSlidingPuzzleGame";
import Board from "./Board";
import Timer from "./Timer";

export default function SlidingPuzzleGame({
  config = null,
  onComplete = null,
  backHref = "/",
}) {
  const [showHelp, setShowHelp] = useState(false);

  const isEmbedded = Boolean(config);
  const isPreviewSandbox = Boolean(config?.isSandbox || config?.isPreview);
  const isLiveAssessment = isEmbedded && !isPreviewSandbox;
  const resolvedDifficulty = config?.difficulty || "easy";
  const resolvedRounds = config?.totalLevels ?? config?.levels ?? null;
  const seedContext =
    config?.assessmentId || config?.attemptId || config?.sectionId || "";

  const {
    state,
    bestMoves,
    startNewGame,
    slideAtIndex,
    handleArrowMove,
    undoMove,
    saveCurrentGame,
    loadSavedGame,
    solveAutomatically,
    handleTimeout,
  } = useSlidingPuzzleGame({
    isAssessment: isEmbedded,
    untimed: isPreviewSandbox,
    initialDifficulty: resolvedDifficulty,
    totalRoundsOverride: resolvedRounds,
    seedContext,
    onComplete,
  });

  // Keyboard navigation: Arrow keys move adjacent tile toward the blank (with preventDefault)
  useEffect(() => {
    const onKeyDown = (e) => {
      if (
        e.key === "ArrowUp" ||
        e.key === "ArrowDown" ||
        e.key === "ArrowLeft" ||
        e.key === "ArrowRight"
      ) {
        if (showHelp || state.busy || state.won || state.phase !== "playing") return;
        e.preventDefault();
        handleArrowMove(e.key);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [showHelp, state.busy, state.won, state.phase, handleArrowMove]);

  const diffPreset = sizeToDifficultyPreset(state.n);
  const solverAllowed = !isLiveAssessment && state.n < 5;

  return (
    <div
      className={
        isEmbedded
          ? "w-full text-slate-800 flex flex-col items-center justify-center py-0 px-1"
          : "sp-theme-adaptive min-h-screen w-full bg-slate-100 dark:bg-slate-950 text-slate-900 dark:text-slate-100 flex flex-col items-center justify-center px-3 py-5 sm:p-6"
      }
    >
      <div
        className={`w-full mx-auto ${
          isEmbedded ? "max-w-[440px] space-y-2" : "max-w-[480px] space-y-3"
        }`}
      >
        {/* Top Bar */}
        {!isEmbedded ? (
          <header className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <Link
                href={backHref}
                className="inline-flex items-center gap-1 text-xs font-bold text-slate-600 dark:text-slate-300 hover:text-blue-600"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                <span>Back</span>
              </Link>
              <span className="text-slate-300 dark:text-slate-700">|</span>
              <h1 className="text-lg sm:text-xl font-black tracking-tight">
                {GAME_TITLE}
              </h1>
            </div>

            <div className="flex items-center gap-1.5">
              {SUPPORTED_SIZES.map((sz) => {
                const selected = state.n === sz;
                return (
                  <button
                    key={sz}
                    type="button"
                    aria-pressed={selected}
                    disabled={state.busy}
                    onClick={() => startNewGame(sz)}
                    className={`px-2.5 py-1 rounded-lg text-xs font-bold cursor-pointer transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 ${
                      selected
                        ? "bg-blue-600 text-white shadow-2xs"
                        : "bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 hover:border-slate-300"
                    }`}
                  >
                    {sz}×{sz}
                  </button>
                );
              })}

              <button
                type="button"
                onClick={() => setShowHelp(true)}
                aria-label="How to play"
                className="p-1.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:text-blue-600 cursor-pointer"
              >
                <HelpCircle className="h-4 w-4" />
              </button>
            </div>
          </header>
        ) : (
          <div className="flex items-center justify-between px-1 gap-2">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
              {GAME_TITLE} · {diffPreset.label}
            </span>
            {!isPreviewSandbox && (
              <button
                type="button"
                onClick={() => setShowHelp(true)}
                className="inline-flex items-center gap-1 rounded-full bg-white hover:bg-slate-50 border border-slate-200 px-2.5 py-1 text-[11px] font-bold text-slate-700 shadow-2xs cursor-pointer"
              >
                <HelpCircle className="h-3.5 w-3.5 text-indigo-600" />
                <span>How to play</span>
              </button>
            )}
          </div>
        )}

        {/* Stats Row */}
        <div className="rounded-xl bg-white/90 dark:bg-slate-900/90 border border-slate-200/90 dark:border-slate-800 px-3.5 py-2 flex items-center justify-between text-xs shadow-2xs">
          <div className="flex items-center gap-3">
            {isEmbedded ? (
              <span className="font-bold text-slate-900 tabular-nums">
                Round {state.roundIndex + 1} of {state.totalRounds}
              </span>
            ) : (
              <span className="font-semibold text-slate-600 dark:text-slate-300">
                {state.n}×{state.n} | Best:{" "}
                <strong className="text-slate-900 dark:text-white">
                  {bestMoves !== null ? `${bestMoves} moves` : "—"}
                </strong>
              </span>
            )}
          </div>

          <div className="flex items-center gap-4">
            <span className="font-semibold text-slate-600 dark:text-slate-300 tabular-nums">
              Moves:{" "}
              <strong className="text-slate-900 dark:text-white">
                {state.moves}
              </strong>
            </span>
            <Timer
              isAssessment={isEmbedded}
              untimed={isPreviewSandbox}
              started={state.started}
              won={state.won}
              elapsed={state.elapsed}
              timerStartedAt={state.timerStartedAt}
              questionStartedAt={state.questionStartedAt}
              timeLimitSeconds={state.timeLimitSeconds}
              phase={state.phase}
              onTimeout={handleTimeout}
            />
          </div>
        </div>

        {/* Status Live Region */}
        {state.statusMessage && (
          <div
            role="status"
            aria-live="polite"
            className={`rounded-xl px-3 py-1.5 text-xs font-bold text-center flex items-center justify-center gap-1.5 border ${
              state.won
                ? "bg-emerald-50 border-emerald-200 text-emerald-700"
                : state.phase === "timeout"
                ? "bg-rose-50 border-rose-200 text-rose-700"
                : "bg-blue-50 border-blue-200 text-blue-800"
            }`}
          >
            {state.won && <CheckCircle2 className="h-3.5 w-3.5" />}
            {state.phase === "timeout" && <AlertCircle className="h-3.5 w-3.5" />}
            <span>{state.statusMessage}</span>
          </div>
        )}
        {!state.statusMessage && <div role="status" className="sr-only" />}

        {/* Smooth Sliding Board */}
        <Board
          tiles={state.tiles}
          n={state.n}
          boardKey={state.boardKey}
          busy={state.busy}
          won={state.won}
          compact={isEmbedded}
          onTileClick={slideAtIndex}
          onSwipeDirection={handleArrowMove}
        />

        {/* Controls */}
        <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5">
          <div className="flex flex-wrap items-center gap-1.5">
            {!isLiveAssessment && (
              <button
                type="button"
                disabled={state.busy}
                onClick={() => startNewGame(state.n)}
                className="inline-flex items-center gap-1.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 px-3 py-1.5 text-xs font-bold hover:border-slate-300 disabled:opacity-45 cursor-pointer shadow-2xs"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span>New game</span>
              </button>
            )}

            <button
              type="button"
              disabled={state.busy || state.won || state.history.length === 0}
              onClick={undoMove}
              className="inline-flex items-center gap-1.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 px-3 py-1.5 text-xs font-bold hover:border-slate-300 disabled:opacity-45 disabled:pointer-events-none cursor-pointer shadow-2xs"
            >
              <Undo2 className="h-3.5 w-3.5" />
              <span>Undo</span>
            </button>

            {solverAllowed && (
              <button
                type="button"
                disabled={state.busy || state.won}
                onClick={solveAutomatically}
                className="inline-flex items-center gap-1.5 rounded-xl bg-blue-600 text-white px-3 py-1.5 text-xs font-bold hover:bg-blue-700 disabled:opacity-45 disabled:pointer-events-none cursor-pointer shadow-2xs"
              >
                <Sparkles className="h-3.5 w-3.5" />
                <span>{state.busy ? "Solving..." : "Solve"}</span>
              </button>
            )}
          </div>

          {!isEmbedded && (
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                disabled={state.busy}
                onClick={saveCurrentGame}
                className="inline-flex items-center gap-1 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 px-2.5 py-1.5 text-xs font-bold hover:border-slate-300 disabled:opacity-45 cursor-pointer shadow-2xs"
              >
                <Save className="h-3.5 w-3.5" />
                <span>Save</span>
              </button>
              <button
                type="button"
                disabled={state.busy}
                onClick={loadSavedGame}
                className="inline-flex items-center gap-1 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 px-2.5 py-1.5 text-xs font-bold hover:border-slate-300 disabled:opacity-45 cursor-pointer shadow-2xs"
              >
                <FolderOpen className="h-3.5 w-3.5" />
                <span>Load</span>
              </button>
            </div>
          )}
        </div>
      </div>

      <HowToPlayModal
        isOpen={showHelp}
        onClose={() => setShowHelp(false)}
        rules={GAME_RULES.sliding}
      />
    </div>
  );
}
