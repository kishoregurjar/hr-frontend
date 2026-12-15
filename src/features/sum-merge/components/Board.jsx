"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Tile from "./Tile";
import TileLayer from "./TileLayer";
import { areOrthogonalAdjacent, getNeighbors, isValidMove } from "../lib/rules";

export default function Board({
  cells,
  board,
  size,
  phase,
  selectedIndex,
  popIndex,
  shakeIndex,
  hintMove,
  exitingTiles,
  compact = false,
  onSelectTile,
  onMergeTiles,
  onClearExiting,
}) {
  const boardInnerRef = useRef(null);
  const tileRefs = useRef(new Map());
  const dragRef = useRef(null);
  const suppressClickRef = useRef(false);

  const [dragState, setDragState] = useState(null);
  const isLocked = phase !== "playing";

  const registerRef = useCallback((index, el) => {
    if (el) tileRefs.current.set(index, el);
    else tileRefs.current.delete(index);
  }, []);

  const validTargets = useMemo(() => {
    const activeFrom = dragState?.active ? dragState.fromIndex : selectedIndex;
    if (activeFrom === null || activeFrom === undefined || isLocked) {
      return new Set();
    }
    const set = new Set();
    for (const n of getNeighbors(activeFrom, size)) {
      if (isValidMove(board, activeFrom, n, size)) {
        set.add(n);
      }
    }
    return set;
  }, [dragState, selectedIndex, isLocked, size, board]);

  const gapPx = size >= 6 ? 6 : size === 5 ? 8 : 10;

  useEffect(() => {
    if (isLocked && dragRef.current) {
      dragRef.current = null;
      setDragState(null);
    }
  }, [isLocked]);

  // Grid-math target detection from pointer coordinates (no elementFromPoint in hot path)
  const getCellFromCoords = useCallback(
    (clientX, clientY) => {
      const el = boardInnerRef.current;
      if (!el) return null;
      const rect = el.getBoundingClientRect();
      if (!rect.width || !rect.height) return null;
      if (
        clientX < rect.left ||
        clientX > rect.right ||
        clientY < rect.top ||
        clientY > rect.bottom
      ) {
        return null;
      }

      const relX = clientX - rect.left;
      const relY = clientY - rect.top;
      const cellSize = (rect.width - gapPx * (size - 1)) / size;
      const col = Math.floor(relX / (cellSize + gapPx));
      const row = Math.floor(relY / (cellSize + gapPx));

      if (row < 0 || row >= size || col < 0 || col >= size) return null;
      return row * size + col;
    },
    [gapPx, size]
  );

  useEffect(() => {
    const handlePointerMove = (e) => {
      const cur = dragRef.current;
      if (!cur || e.pointerId !== cur.pointerId) return;

      const dx = e.clientX - cur.startX;
      const dy = e.clientY - cur.startY;
      const active = cur.active || Math.hypot(dx, dy) > 8;

      const targetIndex = active ? getCellFromCoords(e.clientX, e.clientY) : null;
      const next = { ...cur, dx, dy, active, targetIndex };
      dragRef.current = next;
      if (active) setDragState(next);
    };

    const finishDrag = (e, cancelled = false) => {
      const cur = dragRef.current;
      if (!cur) return;
      if (e && e.pointerId !== undefined && e.pointerId !== cur.pointerId) return;

      dragRef.current = null;
      setDragState(null);

      if (!cur.active) return;

      suppressClickRef.current = true;
      setTimeout(() => {
        suppressClickRef.current = false;
      }, 60);

      if (
        !cancelled &&
        cur.targetIndex !== null &&
        cur.targetIndex !== cur.fromIndex &&
        isValidMove(board, cur.fromIndex, cur.targetIndex, size)
      ) {
        onMergeTiles?.(cur.fromIndex, cur.targetIndex);
      }
    };

    const handleResize = () => {
      if (dragRef.current) {
        dragRef.current = null;
        setDragState(null);
      }
    };

    const handleCancel = (e) => finishDrag(e, true);

    window.addEventListener("pointermove", handlePointerMove, { passive: true });
    window.addEventListener("pointerup", finishDrag);
    window.addEventListener("pointercancel", handleCancel);
    window.addEventListener("resize", handleResize);

    return () => {
      window.removeEventListener("pointermove", handlePointerMove);
      window.removeEventListener("pointerup", finishDrag);
      window.removeEventListener("pointercancel", handleCancel);
      window.removeEventListener("resize", handleResize);
    };
  }, [board, size, getCellFromCoords, onMergeTiles]);

  const handleTilePointerDown = useCallback(
    (e, index) => {
      if (isLocked) return;
      if (e.pointerType === "mouse" && e.button !== 0) return;
      if (!cells[index]) return;

      try {
        e.currentTarget.setPointerCapture?.(e.pointerId);
      } catch {
        // Ignore if pointer capture is unsupported
      }

      dragRef.current = {
        pointerId: e.pointerId,
        fromIndex: index,
        startX: e.clientX,
        startY: e.clientY,
        dx: 0,
        dy: 0,
        active: false,
        targetIndex: null,
      };
    },
    [cells, isLocked]
  );

  const handleTileClick = useCallback(
    (e, index) => {
      if (isLocked) return;
      if (suppressClickRef.current) {
        e.preventDefault();
        return;
      }
      onSelectTile?.(index);
    },
    [isLocked, onSelectTile]
  );

  const handleTileKeyDown = useCallback(
    (e, index, row, col) => {
      if (isLocked) return;

      if (e.key === "Escape") {
        if (selectedIndex !== null) onSelectTile?.(selectedIndex);
        return;
      }

      let dr = 0;
      let dc = 0;
      if (e.key === "ArrowUp") dr = -1;
      else if (e.key === "ArrowDown") dr = 1;
      else if (e.key === "ArrowLeft") dc = -1;
      else if (e.key === "ArrowRight") dc = 1;
      else return;

      e.preventDefault();
      const nr = row + dr;
      const nc = col + dc;
      if (nr < 0 || nr >= size || nc < 0 || nc >= size) return;
      const neighborIndex = nr * size + nc;

      // If current tile is selected and neighbor is a legal merge target, arrow key merges directly!
      if (
        selectedIndex === index &&
        areOrthogonalAdjacent(index, neighborIndex, size) &&
        isValidMove(board, index, neighborIndex, size)
      ) {
        onMergeTiles?.(index, neighborIndex);
        return;
      }

      tileRefs.current.get(neighborIndex)?.focus();
    },
    [isLocked, size, selectedIndex, board, onSelectTile, onMergeTiles]
  );

  const emptySlots = useMemo(() => Array.from({ length: size * size }), [size]);

  return (
    <div className="relative flex items-center justify-center w-full">
      <div
        role="grid"
        aria-label={`Sum Merge ${size} by ${size} board`}
        className={`relative rounded-2xl bg-[#2E5E4B] p-2.5 sm:p-3.5 shadow-md select-none aspect-square ${
          compact
            ? "w-[min(90vw,360px)] lg:w-[clamp(260px,calc(100dvh-430px),380px)]"
            : "w-[min(92vw,440px)] lg:w-[clamp(290px,calc(100dvh-310px),440px)]"
        }`}
        style={{ touchAction: "none" }}
      >
        <div ref={boardInnerRef} className="relative w-full h-full">
          {/* Darker empty board slots */}
          <div
            className="grid w-full h-full"
            style={{
              gridTemplateColumns: `repeat(${size}, minmax(0, 1fr))`,
              gridTemplateRows: `repeat(${size}, minmax(0, 1fr))`,
              gap: `${gapPx}px`,
            }}
          >
            {emptySlots.map((_, idx) => (
              <div
                key={idx}
                className="w-full h-full rounded-xl bg-[#254D3D]"
                aria-hidden="true"
              />
            ))}
          </div>

          {/* Exiting tiles animating cleanly into target cells */}
          <TileLayer
            exitingTiles={exitingTiles}
            size={size}
            gapPx={gapPx}
            onClearExiting={onClearExiting}
          />

          {/* Active number / wildcard tiles */}
          {cells.map((tile, idx) => {
            if (!tile) return null;
            const row = Math.floor(idx / size);
            const col = idx % size;
            const isDraggingThis = dragState?.active && dragState.fromIndex === idx;

            return (
              <Tile
                key={tile.id}
                tile={tile}
                index={idx}
                row={row}
                col={col}
                size={size}
                gapPx={gapPx}
                isSelected={selectedIndex === idx}
                isValidTarget={validTargets.has(idx)}
                isHintSource={hintMove?.[0] === idx}
                isHintTarget={hintMove?.[1] === idx}
                isPopping={popIndex === idx}
                isShaking={shakeIndex === idx}
                dragOffset={isDraggingThis ? { dx: dragState.dx, dy: dragState.dy } : null}
                onPointerDown={handleTilePointerDown}
                onClick={handleTileClick}
                onKeyDown={handleTileKeyDown}
                registerRef={registerRef}
              />
            );
          })}
        </div>
      </div>
    </div>
  );
}
