"use client";

import { useEffect, useState } from "react";
import {
  DOT_ANIMATION_DURATION_MS,
  SWAP_ANIMATION_DURATION_MS,
} from "../lib/config";

/**
 * SVG overlay that animates a single crisp blue ball along the exact connected
 * pipe centerline from START center to END center using requestAnimationFrame.
 * Computes exact CSS Grid cell centers mathematically so swap FLIP transforms
 * never distort the path coordinates.
 */
export default function DotRunner({
  boardRef,
  solvedPath,
  gridSize,
  gapPx = 8,
  active,
}) {
  const [geometry, setGeometry] = useState(null);
  const [dotPos, setDotPos] = useState(null);

  useEffect(() => {
    if (!active || !Array.isArray(solvedPath) || solvedPath.length < 2 || !boardRef?.current) {
      setGeometry(null);
      setDotPos(null);
      return undefined;
    }

    const container = boardRef.current;
    const boardRect = container.getBoundingClientRect();
    if (!boardRect.width || !boardRect.height || !gridSize) return undefined;

    const totalGap = gapPx * Math.max(0, gridSize - 1);
    const cellWidth = (boardRect.width - totalGap) / gridSize;
    const cellHeight = (boardRect.height - totalGap) / gridSize;
    if (cellWidth <= 0 || cellHeight <= 0) return undefined;

    const points = solvedPath.map((cellIndex) => {
      const row = Math.floor(cellIndex / gridSize);
      const col = cellIndex % gridSize;
      return {
        x: col * (cellWidth + gapPx) + cellWidth / 2,
        y: row * (cellHeight + gapPx) + cellHeight / 2,
      };
    });

    if (points.length < 2) return undefined;

    const segments = [];
    let totalLength = 0;
    for (let i = 0; i < points.length - 1; i++) {
      const dx = points[i + 1].x - points[i].x;
      const dy = points[i + 1].y - points[i].y;
      const len = Math.hypot(dx, dy);
      segments.push({ from: points[i], to: points[i + 1], len });
      totalLength += len;
    }

    // Proportional ball size that fits cleanly inside the 34%-wide white pipe channel
    const dotRadius = Math.max(6, Math.min(15, cellWidth * 0.135));

    setGeometry({
      width: boardRect.width,
      height: boardRect.height,
      dotRadius,
    });

    const reducedMotion =
      typeof window !== "undefined" &&
      window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches;

    if (reducedMotion || totalLength === 0) {
      setDotPos(points[points.length - 1]);
      return undefined;
    }

    let startDelayId = null;
    let rafId = null;

    const beginRun = () => {
      const startTime = performance.now();

      const step = (now) => {
        const elapsed = now - startTime;
        const t = Math.min(1, elapsed / DOT_ANIMATION_DURATION_MS);
        const eased = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
        const targetDist = eased * totalLength;

        let walked = 0;
        let current = points[points.length - 1];
        for (const seg of segments) {
          if (walked + seg.len >= targetDist) {
            const localRatio = seg.len > 0 ? (targetDist - walked) / seg.len : 1;
            current = {
              x: seg.from.x + (seg.to.x - seg.from.x) * localRatio,
              y: seg.from.y + (seg.to.y - seg.from.y) * localRatio,
            };
            break;
          }
          walked += seg.len;
        }

        setDotPos(current);
        if (t < 1) {
          rafId = window.requestAnimationFrame(step);
        }
      };

      rafId = window.requestAnimationFrame(step);
    };

    // Place ball at START center immediately, then glide smoothly once the tile swap FLIP settles
    setDotPos(points[0]);
    startDelayId = window.setTimeout(beginRun, SWAP_ANIMATION_DURATION_MS);

    return () => {
      if (startDelayId !== null) {
        window.clearTimeout(startDelayId);
      }
      if (rafId !== null) {
        window.cancelAnimationFrame(rafId);
      }
    };
  }, [active, solvedPath, gridSize, gapPx, boardRef]);

  if (!active || !geometry || !dotPos) return null;

  const r = geometry.dotRadius;

  return (
    <svg
      width={geometry.width}
      height={geometry.height}
      viewBox={`0 0 ${geometry.width} ${geometry.height}`}
      className="absolute inset-0 pointer-events-none z-30"
      aria-hidden="true"
    >
      <g transform={`translate(${dotPos.x}, ${dotPos.y})`}>
        <circle r={r * 1.45} fill="#3B82F6" opacity="0.22" />
        <circle r={r} fill="#2563EB" />
      </g>
    </svg>
  );
}
