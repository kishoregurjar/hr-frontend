"use client";

import {
  useState,
  useRef,
  useCallback,
  useLayoutEffect,
  useEffect,
  useMemo,
} from "react";
import Tile from "./Tile";
import DotRunner from "./DotRunner";
import { TILE_KIND } from "../lib/constants";
import { SWAP_ANIMATION_DURATION_MS } from "../lib/config";

export default function Board({
  grid,
  gridSize,
  selectedIndex,
  solvedPath,
  phase,
  compact = false,
  onSelectTile,
  onSwapTiles,
}) {
  const boardRef = useRef(null);
  const tileElsByIdRef = useRef(new Map());
  const tileElsByIndexRef = useRef(new Map());
  const prevRectsRef = useRef(new Map());
  const shakeTimerRef = useRef(null);

  const [shakingIndex, setShakingIndex] = useState(null);
  const [dragState, setDragState] = useState(null);
  // dragState: { fromIndex, tile, startX, startY, curX, curY, size, active, dropIndex }

  const dragRef = useRef(null);
  const suppressNextClickRef = useRef(false);

  const solvedPathSet = useMemo(() => new Set(solvedPath || []), [solvedPath]);
  const isLocked = phase !== "playing";

  const registerTileRef = useCallback((tileId, index, el) => {
    if (el) {
      tileElsByIdRef.current.set(tileId, el);
      tileElsByIndexRef.current.set(index, el);
    } else {
      tileElsByIndexRef.current.delete(index);
    }
  }, []);

  // FLIP transform-only swap animation (190ms)
  useLayoutEffect(() => {
    const reducedMotion =
      typeof window !== "undefined" &&
      window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches;

    const currentRects = new Map();
    for (const tile of grid) {
      const el = tileElsByIdRef.current.get(tile.id);
      if (el) {
        currentRects.set(tile.id, el.getBoundingClientRect());
      }
    }

    if (!reducedMotion && prevRectsRef.current.size > 0) {
      for (const tile of grid) {
        const el = tileElsByIdRef.current.get(tile.id);
        const prev = prevRectsRef.current.get(tile.id);
        const next = currentRects.get(tile.id);
        if (!el || !prev || !next) continue;

        const dx = prev.left - next.left;
        const dy = prev.top - next.top;
        if (Math.abs(dx) > 1 || Math.abs(dy) > 1) {
          el.animate(
            [
              { transform: `translate3d(${dx}px, ${dy}px, 0)` },
              { transform: "translate3d(0, 0, 0)" },
            ],
            {
              duration: SWAP_ANIMATION_DURATION_MS,
              easing: "cubic-bezier(0.2, 0.8, 0.2, 1)",
            }
          );
        }
      }
    }

    prevRectsRef.current = currentRects;
  }, [grid]);

  // Clear stale drag & shake timers on unmount or phase change
  useEffect(() => {
    if (isLocked && dragRef.current) {
      dragRef.current = null;
      setDragState(null);
    }
  }, [isLocked]);

  useEffect(() => {
    return () => {
      if (shakeTimerRef.current) {
        clearTimeout(shakeTimerRef.current);
      }
    };
  }, []);

  const triggerFixedShake = useCallback((index) => {
    setShakingIndex(index);
    if (shakeTimerRef.current) clearTimeout(shakeTimerRef.current);
    shakeTimerRef.current = setTimeout(() => {
      setShakingIndex(null);
    }, 340);
  }, []);

  // Attach global pointermove / pointerup / resize listeners only while dragging
  useEffect(() => {
    const handlePointerMove = (e) => {
      const current = dragRef.current;
      if (!current || e.pointerId !== current.pointerId) return;

      const dx = e.clientX - current.startX;
      const dy = e.clientY - current.startY;
      const movedEnough = current.active || Math.hypot(dx, dy) > 6;

      let dropIndex = null;
      if (movedEnough && typeof document !== "undefined") {
        const target = document.elementFromPoint(e.clientX, e.clientY);
        const btn = target?.closest?.("[data-tile-index]");
        if (btn) {
          const idx = Number(btn.getAttribute("data-tile-index"));
          const candidate = grid[idx];
          if (
            Number.isInteger(idx) &&
            idx !== current.fromIndex &&
            candidate &&
            !candidate.fixed &&
            candidate.kind === TILE_KIND.PIPE
          ) {
            dropIndex = idx;
          }
        }
      }

      const nextState = {
        ...current,
        curX: e.clientX,
        curY: e.clientY,
        active: movedEnough,
        dropIndex,
      };
      dragRef.current = nextState;
      if (movedEnough) {
        setDragState(nextState);
      }
    };

    const finishDrag = (e, cancelled = false) => {
      const current = dragRef.current;
      if (!current) return;
      if (e && e.pointerId !== undefined && e.pointerId !== current.pointerId) return;

      dragRef.current = null;
      setDragState(null);

      if (cancelled || !current.active) {
        return;
      }

      suppressNextClickRef.current = true;
      setTimeout(() => {
        suppressNextClickRef.current = false;
      }, 60);

      if (current.dropIndex !== null && current.dropIndex !== current.fromIndex) {
        onSwapTiles?.(current.fromIndex, current.dropIndex);
      }
    };

    const handleResize = () => {
      if (dragRef.current) {
        dragRef.current = null;
        setDragState(null);
      }
    };

    const handlePointerCancel = (e) => finishDrag(e, true);

    window.addEventListener("pointermove", handlePointerMove, { passive: true });
    window.addEventListener("pointerup", finishDrag);
    window.addEventListener("pointercancel", handlePointerCancel);
    window.addEventListener("resize", handleResize);

    return () => {
      window.removeEventListener("pointermove", handlePointerMove);
      window.removeEventListener("pointerup", finishDrag);
      window.removeEventListener("pointercancel", handlePointerCancel);
      window.removeEventListener("resize", handleResize);
    };
  }, [grid, onSwapTiles]);

  const handleTilePointerDown = useCallback(
    (e, index) => {
      if (isLocked) return;
      // Only primary mouse button or touch/pen
      if (e.pointerType === "mouse" && e.button !== 0) return;

      const tile = grid[index];
      if (!tile || tile.fixed || tile.kind !== TILE_KIND.PIPE) {
        triggerFixedShake(index);
        return;
      }

      const rect = e.currentTarget.getBoundingClientRect();
      const initial = {
        pointerId: e.pointerId,
        fromIndex: index,
        tile,
        startX: e.clientX,
        startY: e.clientY,
        curX: e.clientX,
        curY: e.clientY,
        size: rect.width,
        active: false,
        dropIndex: null,
      };
      dragRef.current = initial;
    },
    [grid, isLocked, triggerFixedShake]
  );

  const handleTileClick = useCallback(
    (e, index) => {
      if (isLocked) return;
      if (suppressNextClickRef.current) {
        e.preventDefault();
        return;
      }

      const tile = grid[index];
      if (!tile || tile.fixed || tile.kind !== TILE_KIND.PIPE) {
        triggerFixedShake(index);
        return;
      }

      onSelectTile?.(index);
    },
    [grid, isLocked, onSelectTile, triggerFixedShake]
  );

  const handleTileKeyDown = useCallback(
    (e, index, row, col) => {
      if (isLocked) return;
      let nextRow = row;
      let nextCol = col;

      if (e.key === "ArrowUp") nextRow = Math.max(0, row - 1);
      else if (e.key === "ArrowDown") nextRow = Math.min(gridSize - 1, row + 1);
      else if (e.key === "ArrowLeft") nextCol = Math.max(0, col - 1);
      else if (e.key === "ArrowRight") nextCol = Math.min(gridSize - 1, col + 1);
      else return;

      e.preventDefault();
      const nextIndex = nextRow * gridSize + nextCol;
      const targetEl = tileElsByIndexRef.current.get(nextIndex);
      targetEl?.focus();
    },
    [gridSize, isLocked]
  );

  const gapPx = gridSize >= 7 ? 3 : 8;

  return (
    <div className="relative flex justify-center items-center w-full">
      <div
        ref={boardRef}
        role="grid"
        aria-label={`Pipe puzzle ${gridSize} by ${gridSize} grid`}
        style={{
          display: "grid",
          gridTemplateColumns: `repeat(${gridSize}, minmax(0, 1fr))`,
          gap: `${gapPx}px`,
          touchAction: "none",
        }}
        className={`relative mx-auto select-none aspect-square ${
          compact
            ? "w-[min(90vw,360px)] lg:w-[clamp(270px,calc(100dvh-420px),390px)]"
            : "w-[min(92vw,460px)] lg:w-[clamp(300px,calc(100dvh-260px),480px)]"
        }`}
      >
        {grid.map((tile, index) => {
          const row = Math.floor(index / gridSize);
          const col = index % gridSize;
          const isSolvedPath = phase === "solving" && solvedPathSet.has(index);

          return (
            <Tile
              key={tile.id}
              tile={tile}
              index={index}
              row={row}
              col={col}
              isSelected={selectedIndex === index}
              isDropTarget={dragState?.active && dragState.dropIndex === index}
              isDragging={dragState?.active && dragState.fromIndex === index}
              isShaking={shakingIndex === index}
              isSolvedPath={isSolvedPath}
              onPointerDown={handleTilePointerDown}
              onClick={handleTileClick}
              onKeyDown={handleTileKeyDown}
              registerTileRef={registerTileRef}
            />
          );
        })}

        <DotRunner
          boardRef={boardRef}
          solvedPath={solvedPath}
          gridSize={gridSize}
          gapPx={gapPx}
          active={phase === "solving"}
        />
      </div>

      {/* Drag Ghost Overlay (transform-only 60fps follow) */}
      {dragState?.active && (
        <div
          aria-hidden="true"
          style={{
            position: "fixed",
            left: 0,
            top: 0,
            width: `${dragState.size}px`,
            height: `${dragState.size}px`,
            transform: `translate3d(${dragState.curX - dragState.size / 2}px, ${dragState.curY - dragState.size / 2}px, 0) scale(1.06)`,
            pointerEvents: "none",
            zIndex: 60,
          }}
          className="drop-shadow-xl"
        >
          <Tile tile={dragState.tile} index={-1} row={0} col={0} />
        </div>
      )}
    </div>
  );
}
