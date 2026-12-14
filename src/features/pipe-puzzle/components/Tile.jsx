"use client";

import React from "react";
import { DIR, TILE_KIND } from "../lib/constants";
import { describeTileForAria } from "../lib/helpers";

function getEdgePoint(dir) {
  switch (dir) {
    case DIR.N:
      return { x: 50, y: 0 };
    case DIR.E:
      return { x: 100, y: 50 };
    case DIR.S:
      return { x: 50, y: 100 };
    case DIR.W:
      return { x: 0, y: 50 };
    default:
      return null;
  }
}

const ALL_CARDINALS = [DIR.N, DIR.E, DIR.S, DIR.W];

function TileComponent({
  tile,
  index,
  row,
  col,
  isSelected,
  isDropTarget,
  isDragging,
  isShaking,
  isSolvedPath,
  onPointerDown,
  onClick,
  onKeyDown,
  registerTileRef,
}) {
  const isMovable = tile.kind === TILE_KIND.PIPE && !tile.fixed;
  const openDirs = ALL_CARDINALS.filter((d) => (tile.mask & d) !== 0);

  const ariaLabel = describeTileForAria(tile, row, col);

  return (
    <button
      ref={(el) => registerTileRef?.(tile.id, index, el)}
      type="button"
      data-tile-index={index}
      aria-label={ariaLabel}
      aria-pressed={isMovable ? isSelected : undefined}
      onPointerDown={(e) => onPointerDown?.(e, index)}
      onClick={(e) => onClick?.(e, index)}
      onKeyDown={(e) => onKeyDown?.(e, index, row, col)}
      style={{ touchAction: "none" }}
      className={[
        "relative w-full h-full aspect-square rounded-[4px] select-none focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-1",
        "transition-[transform,box-shadow] duration-150 ease-out motion-reduce:transition-none",
        isMovable ? "cursor-grab active:cursor-grabbing" : "cursor-default",
        isSelected ? "ring-2 ring-blue-600 ring-offset-1 scale-[1.04] shadow-md z-20" : "",
        isDropTarget ? "ring-2 ring-sky-400 scale-[1.03] z-10" : "",
        isDragging ? "opacity-35 scale-95" : "",
        isShaking ? "animate-pipe-tile-shake" : "",
      ]
        .filter(Boolean)
        .join(" ")}
    >
      <svg
        viewBox="0 0 100 100"
        className="w-full h-full block rounded-[4px] pointer-events-none"
        aria-hidden="true"
      >
        {tile.kind === TILE_KIND.EMPTY && (
          <>
            <rect
              x="0.75"
              y="0.75"
              width="98.5"
              height="98.5"
              rx="4"
              fill="#DAE0E7"
              stroke="#C5CFD9"
              strokeWidth="1.5"
            />
          </>
        )}

        {(tile.kind === TILE_KIND.START || tile.kind === TILE_KIND.END) && (
          <>
            <rect x="0" y="0" width="100" height="100" rx="4" fill="#2F3A48" />
            {openDirs.map((dir) => {
              const pt = getEdgePoint(dir);
              if (!pt) return null;
              return (
                <line
                  key={dir}
                  x1="50"
                  y1="50"
                  x2={pt.x}
                  y2={pt.y}
                  stroke={isSolvedPath ? "#EFF6FF" : "#FFFFFF"}
                  strokeWidth="26"
                  strokeLinecap="butt"
                />
              );
            })}
            <circle
              cx="50"
              cy="50"
              r="21"
              fill={isSolvedPath ? "#EFF6FF" : "#FFFFFF"}
            />
          </>
        )}

        {tile.kind === TILE_KIND.PIPE && (
          <>
            {/* Pipe base block */}
            <rect
              x="0"
              y="0"
              width="100"
              height="100"
              rx="4"
              fill={isSolvedPath ? "#3E6B89" : "#4F7589"}
            />
            {/* Subtle bottom bevel for crisp tile definition */}
            <rect
              x="0"
              y="94"
              width="100"
              height="6"
              rx="2"
              fill="#000000"
              opacity="0.10"
            />

            {/* Subtle channel shadow for recessed MindmetriQ feel */}
            {openDirs.map((dir) => {
              const pt = getEdgePoint(dir);
              if (!pt) return null;
              return (
                <line
                  key={`sh-${dir}`}
                  x1="50"
                  y1="50"
                  x2={pt.x}
                  y2={pt.y}
                  stroke="#365566"
                  strokeWidth="42"
                  strokeLinecap="square"
                  opacity="0.35"
                />
              );
            })}

            {/* Crisp white pipe channel built from bitmask */}
            {openDirs.map((dir) => {
              const pt = getEdgePoint(dir);
              if (!pt) return null;
              return (
                <line
                  key={`ch-${dir}`}
                  x1="50"
                  y1="50"
                  x2={pt.x}
                  y2={pt.y}
                  stroke={isSolvedPath ? "#EFF6FF" : "#FFFFFF"}
                  strokeWidth="34"
                  strokeLinecap="butt"
                />
              );
            })}
            {/* Center joint square so 90-degree corners have crisp crisp outer & inner edges */}
            <rect
              x="33"
              y="33"
              width="34"
              height="34"
              fill={isSolvedPath ? "#EFF6FF" : "#FFFFFF"}
            />
          </>
        )}
      </svg>
    </button>
  );
}

const Tile = React.memo(TileComponent);
export default Tile;
