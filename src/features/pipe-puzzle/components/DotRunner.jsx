"use client";

import { useEffect, useState } from "react";
import { DOT_ANIMATION_DURATION_MS } from "../lib/config";

/**
 * SVG overlay that animates a glowing blue dot along the exact connected pipe path
 * from START center to END center using requestAnimationFrame.
 */
export default function DotRunner({
  boardRef,
  solvedPath,
  gridSize,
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
    if (!boardRect.width || !boardRect.height) return undefined;

    const points = [];
    for (const cellIndex of solvedPath) {
      const tileEl = container.querySelector(`[data-tile-index="${cellIndex}"]`);
      if (tileEl) {
        const r = tileEl.getBoundingClientRect();
        points.push({
          x: r.left - boardRect.left + r.width / 2,
          y: r.top - boardRect.top + r.height / 2,
        });
      } else {
        const row = Math.floor(cellIndex / gridSize);
        const col = cellIndex % gridSize;
        points.push({
          x: ((col + 0.5) / gridSize) * boardRect.width,
          y: ((row + 0.5) / gridSize) * boardRect.height,
        });
      }
    }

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

    const svgPoints = points.map((p) => `${p.x},${p.y}`).join(" ");
    setGeometry({
      width: boardRect.width,
      height: boardRect.height,
      svgPoints,
    });

    const reducedMotion =
      typeof window !== "undefined" &&
      window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches;

    if (reducedMotion || totalLength === 0) {
      setDotPos(points[points.length - 1]);
      return undefined;
    }

    let rafId = null;
    const startTime = performance.now();

    const step = (now) => {
      const elapsed = now - startTime;
      const t = Math.min(1, elapsed / DOT_ANIMATION_DURATION_MS);
      // Ease in-out for smooth flow feel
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

    setDotPos(points[0]);
    rafId = window.requestAnimationFrame(step);

    return () => {
      if (rafId !== null) {
        window.cancelAnimationFrame(rafId);
      }
    };
  }, [active, solvedPath, gridSize, boardRef]);

  if (!active || !geometry) return null;

  return (
    <svg
      width={geometry.width}
      height={geometry.height}
      viewBox={`0 0 ${geometry.width} ${geometry.height}`}
      className="absolute inset-0 pointer-events-none z-30"
      aria-hidden="true"
    >
      <polyline
        points={geometry.svgPoints}
        fill="none"
        stroke="#3B82F6"
        strokeWidth="6"
        strokeLinecap="round"
        strokeLinejoin="round"
        opacity="0.35"
      />
      {dotPos && (
        <g transform={`translate(${dotPos.x}, ${dotPos.y})`}>
          <circle r="13" fill="#2563EB" opacity="0.25" />
          <circle r="8" fill="#2563EB" stroke="#FFFFFF" strokeWidth="2.5" />
        </g>
      )}
    </svg>
  );
}
