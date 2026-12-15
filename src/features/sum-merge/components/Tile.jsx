"use client";

import React from "react";
import { formatTileLabel, getTileStyle } from "../lib/constants";

function TileComponent({
  tile,
  index,
  row,
  col,
  size,
  gapPx,
  isSelected,
  isValidTarget,
  isHintSource,
  isHintTarget,
  isPopping,
  isShaking,
  dragOffset,
  onPointerDown,
  onClick,
  onKeyDown,
  registerRef,
}) {
  const styleTokens = getTileStyle(tile.value);
  const label = formatTileLabel(tile.value);
  const cellRatio = `calc((100% - ${(size - 1) * gapPx}px) / ${size})`;
  // Percentages inside translate3d() resolve to this tile's own width/height, which equals cellRatio
  const offsetX = `${col * 100}% + ${col * gapPx}px`;
  const offsetY = `${row * 100}% + ${row * gapPx}px`;

  const isDragging = Boolean(dragOffset);
  const transformValue = isDragging
    ? `translate3d(calc(${col * 100}% + ${col * gapPx + dragOffset.dx}px), calc(${row * 100}% + ${row * gapPx + dragOffset.dy}px), 0) scale(1.06)`
    : isSelected
    ? `translate3d(calc(${offsetX}), calc(${offsetY}), 0) scale(1.04)`
    : `translate3d(calc(${offsetX}), calc(${offsetY}), 0)`;

  const fontSizeClass =
    size >= 6
      ? label.length >= 3
        ? "text-sm sm:text-base"
        : "text-base sm:text-xl"
      : size === 5
      ? label.length >= 3
        ? "text-base sm:text-lg"
        : "text-xl sm:text-2xl"
      : size === 4
      ? label.length >= 3
        ? "text-lg sm:text-xl"
        : "text-2xl sm:text-3xl"
      : label.length >= 3
      ? "text-xl sm:text-2xl"
      : "text-3xl sm:text-4xl";

  return (
    <button
      ref={(el) => registerRef?.(index, el)}
      type="button"
      data-tile-index={index}
      aria-label={`Row ${row + 1}, column ${col + 1}, tile ${label}`}
      aria-pressed={isSelected}
      onPointerDown={(e) => onPointerDown?.(e, index)}
      onClick={(e) => onClick?.(e, index)}
      onKeyDown={(e) => onKeyDown?.(e, index, row, col)}
      style={{
        position: "absolute",
        left: 0,
        top: 0,
        width: cellRatio,
        height: cellRatio,
        transform: transformValue,
        backgroundColor: styleTokens.bg,
        color: styleTokens.text,
        boxShadow: isDragging
          ? `0 10px 20px rgba(0,0,0,0.22), 0 4px 0 ${styleTokens.edge}`
          : `0 4px 0 ${styleTokens.edge}`,
        touchAction: "none",
        zIndex: isDragging ? 40 : isSelected ? 25 : isHintSource || isHintTarget ? 20 : 10,
        transition: isDragging
          ? "none"
          : "transform 160ms cubic-bezier(0.22, 1, 0.36, 1), box-shadow 160ms ease-out",
      }}
      className={[
        "rounded-xl font-black flex items-center justify-center select-none cursor-grab active:cursor-grabbing",
        "focus:outline-none focus-visible:ring-3 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-[#2E5E4B]",
        "motion-reduce:transition-none",
        isSelected ? "ring-3 ring-white" : "",
        isValidTarget ? "ring-3 ring-emerald-300 animate-pulse" : "",
        isHintSource ? "ring-3 ring-amber-300 animate-pulse" : "",
        isHintTarget ? "ring-3 ring-sky-300 animate-pulse" : "",
        isPopping ? "animate-sum-merge-pop" : "",
        isShaking ? "animate-pipe-tile-shake" : "",
        fontSizeClass,
      ]
        .filter(Boolean)
        .join(" ")}
    >
      <span className="leading-none tracking-tight pointer-events-none">{label}</span>
    </button>
  );
}

const Tile = React.memo(TileComponent);
export default Tile;
