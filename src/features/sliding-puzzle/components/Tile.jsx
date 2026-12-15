"use client";

import React from "react";

function TileComponent({
  value,
  currentIndex,
  n,
  disabled,
  onClick,
}) {
  const row = Math.floor(currentIndex / n);
  const col = currentIndex % n;
  const isCorrectPos = currentIndex === value - 1;

  const pctSize = `${100 / n}%`;
  const leftPct = `${(col * 100) / n}%`;
  const topPct = `${(row * 100) / n}%`;

  const fontSizeClass =
    n === 3
      ? "text-[clamp(2rem,9vw,3.2rem)]"
      : n === 4
      ? "text-[clamp(1.45rem,6.5vw,2.4rem)]"
      : "text-[clamp(1.15rem,4.8vw,1.8rem)]";

  return (
    <div
      style={{
        position: "absolute",
        width: pctSize,
        height: pctSize,
        left: leftPct,
        top: topPct,
        padding: "3px",
      }}
      className="sp-tile-transition"
    >
      <button
        type="button"
        disabled={disabled}
        onClick={() => onClick?.(currentIndex)}
        aria-label={`Tile ${value}, row ${row + 1}, column ${col + 1}${
          isCorrectPos ? ", in correct position" : ""
        }`}
        style={{
          backgroundColor: "var(--sp-tile-bg)",
          color: "var(--sp-tile-text)",
          borderRadius: "8px",
          boxShadow: isCorrectPos
            ? "inset 0 0 0 2px var(--sp-correct-ring), var(--sp-tile-shadow)"
            : "inset 0 0 0 1px var(--sp-tile-border), var(--sp-tile-shadow)",
        }}
        className={`w-full h-full flex items-center justify-center font-black leading-none select-none cursor-pointer disabled:cursor-default focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-1 ${fontSizeClass}`}
      >
        {value}
      </button>
    </div>
  );
}

const Tile = React.memo(TileComponent);
export default Tile;
