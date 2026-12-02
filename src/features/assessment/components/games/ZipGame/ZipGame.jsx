"use client";

import { useEffect, useMemo, useRef, useState, useCallback, memo } from "react";
import { Clock, HelpCircle, RotateCcw, Undo2, Lightbulb } from "lucide-react";
import { Button } from "@/components/ui/button";
import HowToPlayModal from "../shared/HowToPlayModal";
import GameWinModal from "../shared/GameWinModal";
import { GAME_RULES } from "../shared/gameRules";
import { useGameTimer } from "../shared/useGameTimer";

// PRNG and guaranteed solvable Hamiltonian path generator matching minderWorld
function makeRng(seed) {
  let value = seed >>> 0;
  return () => {
    value += 0x6d2b79f5;
    let t = value;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function shuffle(items, rng = Math.random) {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function allCells(size) {
  const cells = [];
  for (let row = 0; row < size; row++) {
    for (let col = 0; col < size; col++) {
      cells.push(`${row}-${col}`);
    }
  }
  return cells;
}

function getNeighbors(cell, size) {
  const [row, col] = cell.split("-").map(Number);
  return [
    [row - 1, col],
    [row + 1, col],
    [row, col - 1],
    [row, col + 1],
  ]
    .filter(([r, c]) => r >= 0 && r < size && c >= 0 && c < size)
    .map(([r, c]) => `${r}-${c}`);
}

function onwardDegree(cell, visited, size) {
  let degree = 0;
  for (const next of getNeighbors(cell, size)) {
    if (!visited.has(next)) degree += 1;
  }
  return degree;
}

function buildSnakePath(size) {
  const path = [];
  for (let row = size - 1; row >= 0; row--) {
    const cols =
      (size - 1 - row) % 2 === 0
        ? Array.from({ length: size }, (_, i) => i)
        : Array.from({ length: size }, (_, i) => size - 1 - i);

    for (const col of cols) {
      path.push(`${row}-${col}`);
    }
  }
  return path;
}

function generateHamiltonianPath(size, seed = 331680) {
  const total = size * size;
  const maxAttempts = 12;

  for (let attempt = 0; attempt < maxAttempts; attempt++) {
    const rng = makeRng(seed + attempt * 97);
    const starts = shuffle(allCells(size), rng);

    for (const start of starts.slice(0, 10)) {
      const path = [start];
      const visited = new Set(path);

      const walk = () => {
        if (path.length === total) return true;

        const current = path[path.length - 1];
        const options = getNeighbors(current, size).filter((cell) => !visited.has(cell));

        if (options.length === 0) return false;

        const ranked = options
          .map((cell) => ({
            cell,
            degree: onwardDegree(cell, visited, size),
            bias: rng(),
          }))
          .sort((a, b) => {
            if (a.degree !== b.degree) return a.degree - b.degree;
            return a.bias - b.bias;
          });

        for (const { cell } of ranked) {
          visited.add(cell);
          path.push(cell);
          if (walk()) return true;
          path.pop();
          visited.delete(cell);
        }

        return false;
      };

      if (walk()) return path;
    }
  }

  return buildSnakePath(size);
}

function getTurnIndexes(path) {
  const turns = [];
  for (let i = 1; i < path.length - 1; i++) {
    const [pr, pc] = path[i - 1].split("-").map(Number);
    const [cr, cc] = path[i].split("-").map(Number);
    const [nr, nc] = path[i + 1].split("-").map(Number);
    const prevDir = `${cr - pr},${cc - pc}`;
    const nextDir = `${nr - cr},${nc - cc}`;
    if (prevDir !== nextDir) turns.push(i);
  }
  return turns;
}

function buildClueIndexes(path, clueCount, rng) {
  const total = path.length;
  const selected = new Set([0, total - 1]);
  const turnIndexes = shuffle(getTurnIndexes(path), rng);

  for (const index of turnIndexes) {
    if (selected.size >= clueCount) break;
    selected.add(index);
  }

  const spacing = Math.max(3, Math.floor(total / Math.max(4, clueCount)));
  for (let index = spacing; index < total - 1 && selected.size < clueCount; index += spacing) {
    selected.add(index);
  }

  if (selected.size < clueCount) {
    const remaining = shuffle(
      Array.from({ length: total - 2 }, (_, index) => index + 1).filter((index) => !selected.has(index)),
      rng
    );

    for (const index of remaining) {
      if (selected.size >= clueCount) break;
      selected.add(index);
    }
  }

  return Array.from(selected).sort((a, b) => a - b);
}

function buildZipNumbers(path, clueCount, seed = 331680) {
  const numbers = {};
  for (const cell of path) numbers[cell] = " ";

  const rng = makeRng(seed ^ 0x51f15);
  const clueIndexes = buildClueIndexes(path, clueCount, rng);
  clueIndexes.forEach((index, clueNumber) => {
    numbers[path[index]] = clueNumber + 1;
  });

  return numbers;
}

function buildWalls(path, size, wallCount, seed = 764201) {
  const pathEdges = new Set();
  for (let i = 0; i < path.length - 1; i++) {
    pathEdges.add([path[i], path[i + 1]].sort().join("|"));
  }

  const allEdges = [];
  for (let row = 0; row < size; row++) {
    for (let col = 0; col < size; col++) {
      if (row < size - 1) {
        allEdges.push([`${row}-${col}`, `${row + 1}-${col}`].sort().join("|"));
      }
      if (col < size - 1) {
        allEdges.push([`${row}-${col}`, `${row}-${col + 1}`].sort().join("|"));
      }
    }
  }

  const safeEdges = allEdges.filter((edge) => !pathEdges.has(edge));
  return shuffle(safeEdges, makeRng(seed)).slice(0, wallCount);
}

const StaticBoardLayer = memo(function StaticBoardLayer({ size, cellSize, wallsList, isEasy }) {
  const boardPx = size * cellSize;

  return (
    <>
      {/* Inner Grid Lines */}
      {Array.from({ length: size - 1 }).map((_, i) => (
        <line
          key={`h-${i}`}
          x1={0}
          y1={(i + 1) * cellSize}
          x2={boardPx}
          y2={(i + 1) * cellSize}
          stroke="#e2e8f0"
          strokeWidth="1.5"
        />
      ))}
      {Array.from({ length: size - 1 }).map((_, i) => (
        <line
          key={`v-${i}`}
          x1={(i + 1) * cellSize}
          y1={0}
          x2={(i + 1) * cellSize}
          y2={boardPx}
          stroke="#e2e8f0"
          strokeWidth="1.5"
        />
      ))}

      {/* Maze Wall Barriers */}
      {wallsList.map((w, i) => {
        const [c1, c2] = w.split("|");
        const [r1, col1] = c1.split("-").map(Number);
        const [r2, col2] = c2.split("-").map(Number);
        const p1x = col1 * cellSize + cellSize / 2;
        const p1y = r1 * cellSize + cellSize / 2;
        const p2x = col2 * cellSize + cellSize / 2;
        const p2y = r2 * cellSize + cellSize / 2;
        const isVert = p1y === p2y;

        const wx1 = isVert ? (p1x + p2x) / 2 : p1x - cellSize / 2;
        const wy1 = isVert ? p1y - cellSize / 2 : (p1y + p2y) / 2;
        const wx2 = isVert ? (p1x + p2x) / 2 : p1x + cellSize / 2;
        const wy2 = isVert ? p1y + cellSize / 2 : (p1y + p2y) / 2;

        return (
          <line
            key={`wall-${i}`}
            x1={wx1}
            y1={wy1}
            x2={wx2}
            y2={wy2}
            stroke="#0f172a"
            strokeWidth={isEasy ? "6.5" : "5.5"}
            strokeLinecap="square"
          />
        );
      })}
    </>
  );
});

export default function ZipGame({ config = {}, onComplete }) {
  const diff = String(config?.difficulty || "easy").toLowerCase();
  const defaultSize = diff === "easy" ? 5 : diff === "hard" ? 8 : 6;
  const size = Number(config?.size || config?.gridSize) || defaultSize;
  const isEasy = diff === "easy" || (size <= 5 && diff !== "medium" && diff !== "hard");
  const clueCount = Number(config?.clueCount) || (size <= 5 ? 6 : size === 6 ? 8 : 11);
  const wallCount = Number(config?.wallCount) || (size <= 5 ? 6 : size === 6 ? 12 : 24);

  // Generate 100% mathematically guaranteed solvable puzzle with actual Hamiltonian solution
  const generatedPuzzle = useMemo(() => {
    if (config?.numbers && config?.solutionPath && config?.walls) {
      return {
        numbers: config.numbers,
        solutionPath: config.solutionPath,
        walls: config.walls,
      };
    }
    const seed = 331680;
    const solPath = generateHamiltonianPath(size, seed);
    const nums = buildZipNumbers(solPath, clueCount, seed);
    const w = buildWalls(solPath, size, wallCount, seed + 99);
    return {
      numbers: nums,
      solutionPath: solPath,
      walls: w,
    };
  }, [config?.numbers, config?.solutionPath, config?.walls, size, clueCount, wallCount]);

  const numbers = generatedPuzzle.numbers;
  const solutionPath = generatedPuzzle.solutionPath;
  const wallsList = generatedPuzzle.walls;

  const walls = useMemo(() => new Set(wallsList), [wallsList]);

  const hasWall = useCallback(
    (cellA, cellB) => {
      const edge = [cellA, cellB].sort().join("|");
      return walls.has(edge);
    },
    [walls]
  );

  const startCell = useMemo(() => {
    const found = Object.entries(numbers).find(([, val]) => Number(val) === 1);
    return found ? found[0] : (solutionPath?.[0] ?? "0-0");
  }, [numbers, solutionPath]);

  const lastNumber = useMemo(() => {
    const vals = Object.values(numbers).filter((v) => typeof v === "number");
    return vals.length ? Math.max(...vals) : clueCount;
  }, [numbers, clueCount]);

  const [path, setPath] = useState([startCell]);
  const [current, setCurrent] = useState(1);
  const [error, setError] = useState(false);
  const [hint, setHint] = useState(null);
  const [hintsLeft, setHintsLeft] = useState(3);
  const [win, setWin] = useState(false);
  const [showHelp, setShowHelp] = useState(false);
  const [cellSize, setCellSize] = useState(isEasy ? 76 : 48);
  const [lastMoveError, setLastMoveError] = useState("");
  const boardRef = useRef(null);
  const draggingRef = useRef(false);
  const lastPointerCellRef = useRef(null);
  const pathRef = useRef([startCell]);
  const currentRef = useRef(1);
  const solvedRef = useRef(false);
  const rewindsRef = useRef(0);
  const errorsRef = useRef(0);

  const { formatted, startTimer, stopTimer, resetTimer, time } = useGameTimer();

  const getCurrentFromPath = useCallback(
    (nextPath) => {
      for (let i = nextPath.length - 1; i >= 0; i--) {
        if (typeof numbers[nextPath[i]] === "number") {
          return numbers[nextPath[i]];
        }
      }
      return 1;
    },
    [numbers]
  );

  const checkPathError = useCallback(
    (nextPath) => {
      let expected = 1;
      for (let i = 0; i < nextPath.length; i++) {
        const num = numbers[nextPath[i]];
        if (typeof num === "number") {
          if (num !== expected) return true;
          expected += 1;
        }
      }
      return false;
    },
    [numbers]
  );

  const triggerWin = useCallback(() => {
    if (solvedRef.current) return;
    solvedRef.current = true;
    draggingRef.current = false;
    stopTimer();
    setWin(true);
  }, [stopTimer]);

  const applyPath = useCallback(
    (nextPath, { clearHint = true } = {}) => {
      const nextCurr = getCurrentFromPath(nextPath);
      const hasErr = checkPathError(nextPath);
      pathRef.current = nextPath;
      currentRef.current = nextCurr;
      setPath(nextPath);
      setCurrent(nextCurr);
      setError(hasErr);
      if (clearHint) setHint(null);

      if (
        nextPath.length === size * size &&
        !hasErr &&
        numbers[nextPath[nextPath.length - 1]] === lastNumber
      ) {
        triggerWin();
      }
    },
    [getCurrentFromPath, checkPathError, size, numbers, lastNumber, triggerWin]
  );

  const handleSandboxRestart = () => {
    setWin(false);
    solvedRef.current = false;
    draggingRef.current = false;
    lastPointerCellRef.current = null;
    setLastMoveError("");
    applyPath([startCell]);
    resetTimer();
    startTimer();
  };

  useEffect(() => {
    startTimer();
    return () => stopTimer();
  }, [startTimer, stopTimer]);

  useEffect(() => {
    const handleGlobalEnd = () => {
      draggingRef.current = false;
      lastPointerCellRef.current = null;
    };
    window.addEventListener("pointerup", handleGlobalEnd);
    window.addEventListener("pointercancel", handleGlobalEnd);
    return () => {
      window.removeEventListener("pointerup", handleGlobalEnd);
      window.removeEventListener("pointercancel", handleGlobalEnd);
    };
  }, []);

  useEffect(() => {
    const handleResize = () => {
      if (isEasy) {
        // Generous, prominent board dimensions specifically for EASY level (5x5 grid)
        const maxDim =
          typeof window !== "undefined"
            ? Math.min(window.innerWidth - 48, window.innerHeight - 250, 480)
            : 380;
        const calculated = Math.floor(maxDim / size);
        setCellSize(Math.max(48, Math.min(calculated, 76)));
      } else {
        // Untouched original sizing for MEDIUM and HARD levels
        const maxDim =
          typeof window !== "undefined"
            ? Math.min(window.innerWidth - 48, window.innerHeight - 250, 440)
            : 380;
        const calculated = Math.floor(maxDim / size);
        setCellSize(Math.max(28, Math.min(calculated, 54)));
      }
    };

    handleResize();
    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, [size, isEasy]);

  const getPoint = (cell) => {
    const [r, c] = String(cell).split("-").map(Number);
    return {
      x: c * cellSize + cellSize / 2,
      y: r * cellSize + cellSize / 2,
    };
  };

  const handleContinue = () => {
    const rawScore = 100;
    const computedAccuracy = Math.max(
      50,
      Math.round(100 - rewindsRef.current * 4 - errorsRef.current * 3)
    );

    onComplete?.({
      rawScore,
      score: rawScore,
      normalizedScore: rawScore,
      accuracy: computedAccuracy,
      timeSpent: time,
      cellsVisited: pathRef.current.length,
      rewinds: rewindsRef.current,
      errors: errorsRef.current,
      finalState: { path: pathRef.current },
    });
  };

  const move = useCallback(
    (cell, options = {}) => {
      const { allowRewind = true, isDrag = false, pointerOffset = null } = options;
      if (win || solvedRef.current) return;

      const activePath = pathRef.current;
      if (!activePath.length) return;
      const last = activePath[activePath.length - 1];
      if (cell === last) return;

      // Seamless 1-step backtrack when sliding pointer back onto the immediately preceding cell
      if (activePath.length > 1 && cell === activePath[activePath.length - 2]) {
        rewindsRef.current += 1;
        setLastMoveError("");
        applyPath(activePath.slice(0, -1));
        return;
      }

      // Rewind logic when clicking an earlier cell in the existing path
      const existingIdx = activePath.indexOf(cell);
      if (existingIdx !== -1) {
        if (!allowRewind) return;
        rewindsRef.current += 1;
        setLastMoveError("");
        applyPath(activePath.slice(0, existingIdx + 1));
        return;
      }

      const [lr, lc] = String(last).split("-").map(Number);
      const [tr, tc] = String(cell).split("-").map(Number);
      const activeSet = new Set(activePath);

      // Orthogonal straight-line move (1 or more cells)
      if ((lr === tr && lc !== tc) || (lc === tc && lr !== tr)) {
        const isHoriz = lr === tr;
        const delta = isHoriz ? tc - lc : tr - lr;
        const dir = delta > 0 ? 1 : -1;
        const currPath = [...activePath];
        let localCurr = currentRef.current;

        for (
          let c = (isHoriz ? lc : lr) + dir;
          dir > 0 ? c <= (isHoriz ? tc : tr) : c >= (isHoriz ? tc : tr);
          c += dir
        ) {
          const step = isHoriz ? `${lr}-${c}` : `${c}-${lc}`;
          const prevTip = currPath[currPath.length - 1];

          if (hasWall(prevTip, step)) {
            errorsRef.current += 1;
            break;
          }

          if (activeSet.has(step)) {
            errorsRef.current += 1;
            break;
          }

          currPath.push(step);
          activeSet.add(step);
          const next = numbers[step];
          if (typeof next === "number") {
            if (next !== localCurr + 1) {
              break;
            }
            localCurr = next;
          }
        }

        if (currPath.length > activePath.length) {
          setLastMoveError("");
          applyPath(currPath);
        }
        return;
      }

      // Smooth diagonal corner bridging while dragging around turns
      if (isDrag && Math.abs(tr - lr) === 1 && Math.abs(tc - lc) === 1) {
        const viaColFirst = `${lr}-${tc}`;
        const viaRowFirst = `${tr}-${lc}`;
        const canBridge = (mid) =>
          !activeSet.has(mid) && !hasWall(last, mid) && !hasWall(mid, cell);

        const colOk = canBridge(viaColFirst);
        const rowOk = canBridge(viaRowFirst);
        if (!colOk && !rowOk) return;

        let chosen = colOk ? viaColFirst : viaRowFirst;
        if (colOk && rowOk) {
          const colNum = numbers[viaColFirst];
          const rowNum = numbers[viaRowFirst];
          const colWrong = typeof colNum === "number" && colNum !== currentRef.current + 1;
          const rowWrong = typeof rowNum === "number" && rowNum !== currentRef.current + 1;

          if (colWrong !== rowWrong) {
            chosen = colWrong ? viaRowFirst : viaColFirst;
          } else if (pointerOffset) {
            const dr = tr - lr;
            const dc = tc - lc;
            const distHoriz = dr > 0 ? pointerOffset.ny : 1 - pointerOffset.ny;
            const distVert = dc > 0 ? pointerOffset.nx : 1 - pointerOffset.nx;
            chosen = distHoriz < distVert ? viaColFirst : viaRowFirst;
          }
        }

        const currPath = [...activePath, chosen];
        const midNum = numbers[chosen];
        const midBroken = typeof midNum === "number" && midNum !== currentRef.current + 1;
        if (!midBroken) {
          currPath.push(cell);
        }

        setLastMoveError("");
        applyPath(currPath);
      }
    },
    [win, hasWall, numbers, applyPath]
  );

  const resolveCellFromPointer = useCallback(
    (clientX, clientY) => {
      const el = boardRef.current;
      if (!el) return null;
      const rect = el.getBoundingClientRect();
      const x = clientX - rect.left - el.clientLeft;
      const y = clientY - rect.top - el.clientTop;
      const col = Math.floor(x / cellSize);
      const row = Math.floor(y / cellSize);
      if (row < 0 || row >= size || col < 0 || col >= size) return null;
      return {
        key: `${row}-${col}`,
        nx: (x - col * cellSize) / cellSize,
        ny: (y - row * cellSize) / cellSize,
      };
    },
    [cellSize, size]
  );

  const handlePointerDown = useCallback(
    (e) => {
      if (e.pointerType === "mouse" && e.button !== 0) return;
      const hit = resolveCellFromPointer(e.clientX, e.clientY);
      if (!hit) return;
      e.currentTarget.setPointerCapture?.(e.pointerId);
      draggingRef.current = true;
      lastPointerCellRef.current = hit.key;
      move(hit.key, {
        allowRewind: true,
        isDrag: false,
        pointerOffset: { nx: hit.nx, ny: hit.ny },
      });
    },
    [resolveCellFromPointer, move]
  );

  const handlePointerMove = useCallback(
    (e) => {
      if (!draggingRef.current) return;
      const hit = resolveCellFromPointer(e.clientX, e.clientY);
      if (!hit) {
        lastPointerCellRef.current = null;
        return;
      }
      if (hit.key === lastPointerCellRef.current) return;
      lastPointerCellRef.current = hit.key;
      move(hit.key, {
        allowRewind: false,
        isDrag: true,
        pointerOffset: { nx: hit.nx, ny: hit.ny },
      });
    },
    [resolveCellFromPointer, move]
  );

  const endDrag = useCallback((e) => {
    draggingRef.current = false;
    lastPointerCellRef.current = null;
    if (e?.pointerId != null && boardRef.current?.hasPointerCapture?.(e.pointerId)) {
      try {
        boardRef.current.releasePointerCapture(e.pointerId);
      } catch {}
    }
  }, []);

  const handleUndo = () => {
    if (pathRef.current.length <= 1 || win) return;
    applyPath(pathRef.current.slice(0, -1));
  };

  const handleReset = () => {
    solvedRef.current = false;
    draggingRef.current = false;
    lastPointerCellRef.current = null;
    setLastMoveError("");
    applyPath([startCell]);
  };

  const showHint = () => {
    if (win || !Array.isArray(solutionPath) || solutionPath.length === 0 || hintsLeft <= 0) return;

    let newPath = [...pathRef.current];

    // Align with ground truth solution path
    while (newPath.length > 0) {
      let valid = true;
      for (let i = 0; i < newPath.length; i++) {
        if (newPath[i] !== solutionPath[i]) {
          valid = false;
          break;
        }
      }
      if (valid) break;
      newPath.pop();
    }

    if (newPath.length === 0) newPath = [startCell];

    setLastMoveError("");
    applyPath(newPath, { clearHint: false });

    const nextStep = solutionPath[newPath.length];
    if (nextStep) {
      setHint({ from: newPath[newPath.length - 1], to: nextStep });
      setHintsLeft((prev) => prev - 1);
    }
  };

  const pathSet = useMemo(() => new Set(path), [path]);

  const pathPoints = useMemo(() => {
    if (path.length < 2) return "";
    return path
      .map((cell) => {
        const [r, c] = cell.split("-").map(Number);
        return `${c * cellSize + cellSize / 2},${r * cellSize + cellSize / 2}`;
      })
      .join(" ");
  }, [path, cellSize]);

  const gridCells = useMemo(() => {
    const items = [];
    for (let r = 0; r < size; r++) {
      for (let c = 0; c < size; c++) {
        const key = `${r}-${c}`;
        items.push({ key, num: numbers[key] });
      }
    }
    return items;
  }, [size, numbers]);

  return (
    <div className="mx-auto flex w-full max-w-2xl flex-col items-center select-none py-2 px-3">
      {/* Top Controls Bar */}
      <div className="mb-4 flex w-full items-center justify-between">
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => setShowHelp(true)}
            className="flex items-center gap-1.5 rounded-full font-medium"
          >
            <HelpCircle size={15} />
            How to play
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={showHint}
            disabled={hintsLeft <= 0 || win}
            className="flex items-center gap-1.5 rounded-full font-medium"
          >
            <Lightbulb size={15} className="text-orange-500" />
            Hint ({hintsLeft})
          </Button>
          <Button
            variant="outline"
            size="icon"
            onClick={handleUndo}
            disabled={path.length <= 1 || win}
            title="Undo"
            className="h-9 w-9 rounded-full"
          >
            <Undo2 size={16} />
          </Button>
          <Button
            variant="outline"
            size="icon"
            onClick={handleReset}
            disabled={path.length <= 1 || win}
            title="Reset path"
            className="h-9 w-9 rounded-full"
          >
            <RotateCcw size={16} />
          </Button>
        </div>
      </div>

      {/* Target Checkpoint Badge */}
      <div className="mb-3 text-center bg-orange-50/80 dark:bg-orange-950/20 border border-orange-200 dark:border-orange-900/40 rounded-2xl py-2 px-6 mx-auto shadow-xs">
        <p className="text-[10px] font-black tracking-widest text-orange-600 dark:text-orange-400 uppercase">
          Target Checkpoint
        </p>
        <p className="text-2xl font-black text-foreground">{lastNumber}</p>
      </div>

      {/* Error / Status Text */}
      <div className="text-center min-h-5 mb-2 text-xs font-semibold">
        {error && <span className="text-destructive">Oops! Follow checkpoints in numeric order.</span>}
        {!error && current === lastNumber && path.length !== size * size && (
          <span className="text-destructive">Please cover all cells to complete the path!</span>
        )}
        {lastMoveError && <span className="text-destructive">{lastMoveError}</span>}
      </div>

      {/* Main Grid Board with Exact minderWorld SVG & Div Overlay */}
      <div
        ref={boardRef}
        className="relative mx-auto overflow-hidden rounded-2xl border-2 border-slate-900 dark:border-slate-700 bg-card shadow-lg touch-none select-none"
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={endDrag}
        onPointerCancel={endDrag}
        style={{ width: size * cellSize + 4, height: size * cellSize + 4 }}
      >
        <svg
          className="pointer-events-none absolute left-0 top-0 z-0"
          width={size * cellSize}
          height={size * cellSize}
        >
          <StaticBoardLayer
            size={size}
            cellSize={cellSize}
            wallsList={wallsList}
            isEasy={isEasy}
          />

          {/* User Path Polyline (single GPU-friendly stroke) */}
          {pathPoints && (
            <polyline
              points={pathPoints}
              fill="none"
              stroke={error ? "#ef4444" : "#ff7a00"}
              strokeWidth={cellSize * 0.4}
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          )}

          {/* Hint Overlay */}
          {hint &&
            (() => {
              const A = getPoint(hint.from);
              const B = getPoint(hint.to);
              return (
                <g>
                  <line
                    x1={A.x}
                    y1={A.y}
                    x2={B.x}
                    y2={B.y}
                    stroke="#f59e0b"
                    strokeWidth={isEasy ? "10" : "8"}
                    strokeDasharray="6 6"
                    className="animate-pulse"
                  />
                  <circle cx={B.x} cy={B.y} r={isEasy ? 9 : 7} fill="#f59e0b" />
                </g>
              );
            })()}
        </svg>

        {/* Interactive Cells */}
        <div
          className="relative z-10 grid"
          style={{ gridTemplateColumns: `repeat(${size}, ${cellSize}px)` }}
        >
          {gridCells.map(({ key, num }) => {
            const isPath = pathSet.has(key);

            return (
              <div
                key={key}
                data-key={key}
                style={{ width: cellSize, height: cellSize }}
                className="flex cursor-pointer items-center justify-center select-none"
              >
                {typeof num === "number" && (
                  <div
                    className="flex select-none items-center justify-center rounded-full font-black shadow-xs transition-colors duration-75"
                    style={{
                      width: cellSize * 0.65,
                      height: cellSize * 0.65,
                      fontSize: cellSize * 0.35,
                      backgroundColor: isPath
                        ? error
                          ? "#ef4444"
                          : "#ff7a00"
                        : "#f1f5f9",
                      color: isPath ? "#ffffff" : "#1e293b",
                    }}
                  >
                    {num}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Progress Footer */}
      <div className="mt-3 text-center text-xs font-semibold text-muted-foreground">
        Path length: <span className="text-foreground">{path.length}</span> / {size * size}
      </div>

      {/* Rules Modal */}
      <HowToPlayModal
        isOpen={showHelp}
        onClose={() => setShowHelp(false)}
        rules={GAME_RULES.zip}
      />

      {/* Win Completion Modal */}
      <GameWinModal
        isOpen={win}
        score={100}
        time={formatted}
        isSandbox={Boolean(config?.isSandbox || config?.isPreview)}
        message="Phenomenal! You successfully traversed the complete Zip grid in flawless order!"
        onContinue={handleContinue}
        onRestart={handleSandboxRestart}
      />
    </div>
  );
}
