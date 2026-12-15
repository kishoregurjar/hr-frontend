"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft, Calendar, CheckCircle2, HelpCircle, AlertCircle } from "lucide-react";
import { GAME_TITLE, normalizeDifficulty } from "../lib/config";
import { getDailyUtcDateKey } from "../lib/rng";
import { getTilesLeft } from "../lib/rules";
import { useSumMergeGame } from "../hooks/useSumMergeGame";
import Board from "./Board";
import Controls from "./Controls";
import DeadEndBanner from "./DeadEndBanner";
import DifficultyTabs from "./DifficultyTabs";
import HowToPlay from "./HowToPlay";
import Stopwatch from "./Stopwatch";
import WinModal from "./WinModal";

export default function SumMergeGame({
  config = null,
  onComplete = null,
  backHref = "/",
}) {
  const [showHelp, setShowHelp] = useState(false);

  const isEmbedded = Boolean(config);
  const isPreviewSandbox = Boolean(config?.isSandbox || config?.isPreview);
  const resolvedDifficulty = normalizeDifficulty(
    config?.difficulty || (isEmbedded ? "medium" : "easy"),
    !isEmbedded
  );
  const seedContext =
    config?.assessmentId || config?.attemptId || config?.sectionId || "";
  const resolvedTotalLevels = Math.max(
    1,
    Number(config?.totalLevels ?? config?.levels ?? 3) || 3
  );

  const {
    state,
    savedProgress,
    announcement,
    selectTile,
    mergeTiles,
    undoMove,
    restartLevel,
    switchModeOrDifficulty,
    nextLevel,
    requestHint,
    handleTimeout,
    clearExitingTile,
    dismissToast,
  } = useSumMergeGame({
    isAssessment: isEmbedded,
    untimed: isPreviewSandbox,
    initialDifficulty: resolvedDifficulty,
    totalLevels: resolvedTotalLevels,
    seedContext,
    onComplete,
  });

  // Keyboard shortcut: Ctrl/Cmd+Z for Undo
  useEffect(() => {
    const onKeyDown = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "z") {
        e.preventDefault();
        undoMove();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [undoMove]);

  // Auto-dismiss transient hint toast cleanly
  useEffect(() => {
    if (!state.toastMessage) return undefined;
    const id = setTimeout(() => dismissToast(), 2600);
    return () => clearTimeout(id);
  }, [state.toastMessage, dismissToast]);

  const tilesLeft = getTilesLeft(state.board);
  const dailyDoneMs = savedProgress?.dailyCompleted?.[getDailyUtcDateKey()];
  const levelLabel = isEmbedded
    ? `LEVEL ${String(state.assessmentRoundIndex + 1).padStart(2, "0")} / ${String(
        state.assessmentTotalRounds
      ).padStart(2, "0")}`
    : state.mode === "daily"
    ? "DAILY"
    : state.mode === "unlimited"
    ? "UNLIMITED"
    : `LEVEL ${String(state.levelNumber).padStart(2, "0")}`;

  return (
    <div
      className={
        isEmbedded
          ? "w-full text-slate-800 flex flex-col items-center justify-center py-0 px-1"
          : "min-h-screen w-full bg-[#F6F8F7] text-slate-800 flex flex-col items-center justify-center px-3 py-4 sm:p-6"
      }
    >
      <div
        className={`w-full mx-auto ${
          isEmbedded ? "max-w-[440px] space-y-2" : "max-w-[500px] space-y-3"
        }`}
      >
        {/* Top Header */}
        {!isEmbedded ? (
          <header className="space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <Link
                  href={backHref}
                  className="inline-flex items-center gap-1 text-xs font-bold text-slate-500 hover:text-slate-900"
                >
                  <ArrowLeft className="h-3.5 w-3.5" />
                  <span>Back</span>
                </Link>
                <span className="text-slate-300">|</span>
                <h1 className="text-lg sm:text-xl font-black text-slate-900 tracking-tight">
                  {GAME_TITLE}
                </h1>
              </div>

              <nav className="flex items-center gap-1 sm:gap-1.5 text-xs font-bold">
                {[
                  { id: "play", label: "Play" },
                  { id: "daily", label: "Daily" },
                  { id: "unlimited", label: "Unlimited" },
                ].map((tab) => {
                  const active = state.mode === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => switchModeOrDifficulty({ mode: tab.id })}
                      className={`px-2.5 py-1 rounded-lg cursor-pointer transition-colors ${
                        active
                          ? "bg-slate-900 text-white"
                          : "text-slate-600 hover:bg-slate-200/70"
                      }`}
                    >
                      {tab.label}
                    </button>
                  );
                })}
                <button
                  type="button"
                  onClick={() => setShowHelp(true)}
                  className="px-2 py-1 rounded-lg text-slate-600 hover:bg-slate-200/70 cursor-pointer inline-flex items-center gap-1"
                >
                  <HelpCircle className="h-3.5 w-3.5 text-[#2E5E4B]" />
                  <span className="hidden sm:inline">How to play</span>
                </button>
              </nav>
            </div>

            {state.mode !== "daily" && (
              <div className="rounded-xl bg-emerald-50 border border-emerald-200/80 px-3 py-1.5 flex items-center justify-between text-xs">
                <span className="font-semibold text-emerald-950 flex items-center gap-1.5">
                  <Calendar className="h-3.5 w-3.5 text-[#2E5E4B]" />
                  {dailyDoneMs
                    ? `Daily puzzle solved (${Math.round(dailyDoneMs / 1000)}s)`
                    : "Today's daily puzzle is ready. Play it"}
                </span>
                <button
                  type="button"
                  onClick={() => switchModeOrDifficulty({ mode: "daily" })}
                  className="font-extrabold text-[#2E5E4B] hover:underline cursor-pointer"
                >
                  {dailyDoneMs ? "Replay" : "Play Daily"}
                </button>
              </div>
            )}

            <DifficultyTabs
              activeDifficulty={state.difficulty}
              onSelectDifficulty={(diff) =>
                switchModeOrDifficulty({
                  mode: state.mode === "daily" ? "play" : state.mode,
                  difficulty: diff,
                })
              }
            />
          </header>
        ) : (
          <div className="flex items-center justify-between px-1 gap-2">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
              {GAME_TITLE}
            </span>
            {!isPreviewSandbox && (
              <button
                type="button"
                onClick={() => setShowHelp(true)}
                className="inline-flex items-center gap-1 rounded-full bg-white hover:bg-slate-50 border border-slate-200 px-2.5 py-1 text-[11px] font-bold text-slate-700 shadow-2xs cursor-pointer"
              >
                <HelpCircle className="h-3.5 w-3.5 text-[#2E5E4B]" />
                <span>How to play</span>
              </button>
            )}
          </div>
        )}

        {/* Subheader Info Row matching Reference */}
        <div className="flex items-center justify-between px-1">
          <div className="space-y-0.5">
            <p className="text-xs font-extrabold tracking-wider text-slate-900">
              {levelLabel}
            </p>
            <p className="text-xs text-slate-500 font-medium capitalize">
              {state.difficulty} · {state.size} × {state.size}
            </p>
          </div>

          <div className="text-right space-y-0.5">
            <div className="flex items-center justify-end gap-2">
              <Stopwatch
                isAssessment={isEmbedded}
                untimed={isPreviewSandbox}
                timerRunning={state.timerRunning}
                timerStartedAt={state.timerStartedAt}
                elapsedMs={state.elapsedMs}
                questionStartedAt={state.questionStartedAt}
                timeLimitSeconds={state.timeLimitSeconds}
                phase={state.phase}
                onTimeout={handleTimeout}
              />
            </div>
            <p className="text-xs text-slate-500 font-semibold tabular-nums">
              {tilesLeft} {tilesLeft === 1 ? "tile" : "tiles"} left
            </p>
          </div>
        </div>

        {/* Transient Hint Rewind / Dead-End Notices */}
        {state.toastMessage && (
          <div className="rounded-xl bg-sky-50 border border-sky-200 px-3 py-1.5 text-xs font-semibold text-sky-900 text-center">
            {state.toastMessage}
          </div>
        )}
        <DeadEndBanner visible={state.deadEnd && state.phase === "playing"} />

        {/* Dark Green Square Board */}
        <Board
          cells={state.cells}
          board={state.board}
          size={state.size}
          phase={state.phase}
          selectedIndex={state.selectedIndex}
          popIndex={state.popIndex}
          shakeIndex={state.shakeIndex}
          hintMove={state.hintMove}
          exitingTiles={state.exitingTiles}
          compact={isEmbedded}
          onSelectTile={selectTile}
          onMergeTiles={mergeTiles}
          onClearExiting={clearExitingTile}
        />

        {/* Assessment Inline Level Status */}
        {isEmbedded && state.phase === "won" && (
          <div className="flex justify-center">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 border border-emerald-200 px-3 py-1 text-xs font-bold text-emerald-700">
              <CheckCircle2 className="h-3.5 w-3.5" />
              Cleared! Loading next...
            </span>
          </div>
        )}
        {isEmbedded && state.phase === "timeout" && (
          <div className="flex justify-center">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-rose-50 border border-rose-200 px-3 py-1 text-xs font-bold text-rose-700">
              <AlertCircle className="h-3.5 w-3.5" />
              Time up! Moving to next...
            </span>
          </div>
        )}

        {/* Controls Bar */}
        <Controls
          canUndo={state.history.length > 0}
          moves={state.moves}
          isPlaying={state.phase === "playing"}
          showHint={!isEmbedded || isPreviewSandbox}
          showSaveNote={!isEmbedded}
          onUndo={undoMove}
          onHint={requestHint}
          onRestart={restartLevel}
        />

        {/* Screen reader announcements */}
        <div className="sr-only" aria-live="polite">
          {announcement}
        </div>
      </div>

      {/* Standalone Win Modal */}
      {!isEmbedded && (
        <WinModal
          open={state.won}
          mode={state.mode}
          levelNumber={state.levelNumber}
          targetTotal={state.targetTotal}
          elapsedMs={state.elapsedMs}
          moves={state.moves}
          hintsUsed={state.hintsUsed}
          undosUsed={state.undosUsed}
          onNextLevel={nextLevel}
          onReplay={restartLevel}
          onBack={() => switchModeOrDifficulty({ mode: "play", levelNumber: 1 })}
        />
      )}

      <HowToPlay open={showHelp} onClose={() => setShowHelp(false)} />
    </div>
  );
}
