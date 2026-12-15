"use client";

import { useEffect, useState } from "react";
import { formatTileLabel, getTileStyle } from "../lib/constants";

function ExitingTile({ item, size, gapPx, onDone }) {
  const [moved, setMoved] = useState(false);

  const fromRow = Math.floor(item.fromIndex / size);
  const fromCol = item.fromIndex % size;
  const toRow = Math.floor(item.toIndex / size);
  const toCol = item.toIndex % size;

  useEffect(() => {
    const raf = window.requestAnimationFrame(() => setMoved(true));
    return () => window.cancelAnimationFrame(raf);
  }, []);

  const row = moved ? toRow : fromRow;
  const col = moved ? toCol : fromCol;

  const cellRatio = `calc((100% - ${(size - 1) * gapPx}px) / ${size})`;
  // Percentages inside translate3d() resolve to the exiting tile's own size (= cellRatio)
  const offsetX = `calc(${col * 100}% + ${col * gapPx}px)`;
  const offsetY = `calc(${row * 100}% + ${row * gapPx}px)`;
  const styleTokens = getTileStyle(item.value);

  return (
    <div
      aria-hidden="true"
      onTransitionEnd={() => onDone?.(item.key)}
      style={{
        position: "absolute",
        left: 0,
        top: 0,
        width: cellRatio,
        height: cellRatio,
        transform: `translate3d(${offsetX}, ${offsetY}, 0) scale(${moved ? 0.85 : 1})`,
        opacity: moved ? 0 : 1,
        backgroundColor: styleTokens.bg,
        color: styleTokens.text,
        boxShadow: `0 4px 0 ${styleTokens.edge}`,
        pointerEvents: "none",
        zIndex: 15,
        transition:
          "transform 190ms cubic-bezier(0.22, 1, 0.36, 1), opacity 190ms ease-out",
      }}
      className="rounded-xl font-black text-xl sm:text-2xl flex items-center justify-center motion-reduce:hidden"
    >
      <span>{formatTileLabel(item.value)}</span>
    </div>
  );
}

export default function TileLayer({ exitingTiles, size, gapPx, onClearExiting }) {
  if (!exitingTiles || exitingTiles.length === 0) return null;

  return (
    <>
      {exitingTiles.map((item) => (
        <ExitingTile
          key={item.key}
          item={item}
          size={size}
          gapPx={gapPx}
          onDone={onClearExiting}
        />
      ))}
    </>
  );
}
