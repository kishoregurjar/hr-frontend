"use client";

import { useMemo, useRef } from "react";
import Tile from "./Tile";

export default function Board({
  tiles,
  n,
  boardKey,
  busy,
  won,
  compact = false,
  onTileClick,
  onSwipeDirection,
}) {
  const swipeStartRef = useRef(null);

  // Stable list of tile values 1..n*n-1: DOM nodes are created ONCE per boardKey
  // and only left/top percentages update on every slide.
  const tileValues = useMemo(() => {
    const count = n * n - 1;
    const values = new Array(count);
    for (let i = 0; i < count; i++) {
      values[i] = i + 1;
    }
    return values;
  }, [n]);

  const positionByValue = useMemo(() => {
    const pos = new Int16Array(n * n);
    for (let idx = 0; idx < tiles.length; idx++) {
      pos[tiles[idx]] = idx;
    }
    return pos;
  }, [tiles, n]);

  const handlePointerDown = (e) => {
    if (busy || won) return;
    swipeStartRef.current = { x: e.clientX, y: e.clientY };
  };

  const handlePointerUp = (e) => {
    const start = swipeStartRef.current;
    swipeStartRef.current = null;
    if (!start || busy || won) return;

    const dx = e.clientX - start.x;
    const dy = e.clientY - start.y;
    const dist = Math.hypot(dx, dy);
    if (dist < 28) return; // Let normal click/tap handle short taps

    if (Math.abs(dx) > Math.abs(dy)) {
      onSwipeDirection?.(dx > 0 ? "ArrowRight" : "ArrowLeft");
    } else {
      onSwipeDirection?.(dy > 0 ? "ArrowDown" : "ArrowUp");
    }
  };

  return (
    <div className="relative flex justify-center items-center w-full">
      <div
        role="grid"
        aria-label={`${n} by ${n} sliding puzzle board`}
        onPointerDown={handlePointerDown}
        onPointerUp={handlePointerUp}
        onPointerCancel={() => {
          swipeStartRef.current = null;
        }}
        style={{
          backgroundColor: "var(--sp-board-bg)",
          border: "1px solid var(--sp-board-border)",
          padding: "6px",
          touchAction: "manipulation",
        }}
        className={`relative rounded-xl aspect-square shadow-inner ${
          compact
            ? "w-[min(90vw,360px)] lg:w-[clamp(260px,calc(100dvh-420px),380px)]"
            : "w-[min(92vw,440px)]"
        }`}
      >
        <div key={boardKey} className="relative w-full h-full">
          {tileValues.map((value) => (
            <Tile
              key={value}
              value={value}
              currentIndex={positionByValue[value]}
              n={n}
              disabled={busy || won}
              onClick={onTileClick}
            />
          ))}
        </div>
      </div>
    </div>
  );
}
