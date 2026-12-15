import { SUPPORTED_SIZES, isSolvable, isValidPermutation } from "./engine.js";

const SAVE_KEY = "sp.save";
const bestKey = (n) => `sp.best.${n}`;

// In-memory fallback if localStorage is blocked or unavailable
const memoryFallback = new Map();

function safeGetItem(key) {
  if (typeof window !== "undefined") {
    try {
      const val = window.localStorage.getItem(key);
      if (val !== null) return val;
    } catch {
      // Fallback below
    }
  }
  return memoryFallback.has(key) ? memoryFallback.get(key) : null;
}

function safeSetItem(key, value) {
  memoryFallback.set(key, value);
  if (typeof window !== "undefined") {
    try {
      window.localStorage.setItem(key, value);
    } catch {
      // Ignore storage quota or blocked storage errors
    }
  }
}

export function getBestMoves(n) {
  const raw = safeGetItem(bestKey(n));
  if (raw === null) return null;
  const parsed = Number(raw);
  return Number.isInteger(parsed) && parsed > 0 ? parsed : null;
}

export function updateBestMoves(n, moves) {
  if (!SUPPORTED_SIZES.includes(Number(n)) || !Number.isInteger(moves) || moves <= 0) {
    return getBestMoves(n);
  }
  const current = getBestMoves(n);
  if (current === null || moves < current) {
    safeSetItem(bestKey(n), String(moves));
    return moves;
  }
  return current;
}

export function saveGameState({ n, tiles, moves, elapsed }) {
  try {
    const payload = JSON.stringify({
      n: Number(n),
      tiles: Array.isArray(tiles) ? tiles.slice() : [],
      moves: Math.max(0, Number(moves) || 0),
      elapsed: Math.max(0, Number(elapsed) || 0),
    });
    safeSetItem(SAVE_KEY, payload);
    return true;
  } catch {
    return false;
  }
}

export function validateSavedGame(parsed) {
  if (!parsed || typeof parsed !== "object") return null;
  const n = Number(parsed.n);
  if (!SUPPORTED_SIZES.includes(n)) return null;

  const tiles = parsed.tiles;
  if (!Array.isArray(tiles) || tiles.length !== n * n) return null;
  if (!isValidPermutation(tiles, n)) return null;
  if (!isSolvable(tiles, n)) return null;

  const moves = Math.max(0, Math.floor(Number(parsed.moves) || 0));
  const elapsed = Math.max(0, Number(parsed.elapsed) || 0);
  return { n, tiles: tiles.slice(), moves, elapsed };
}

export function loadGameState() {
  try {
    const raw = safeGetItem(SAVE_KEY);
    if (!raw) return { ok: false, error: "No saved game found.", state: null };
    const parsed = JSON.parse(raw);
    const valid = validateSavedGame(parsed);
    if (!valid) {
      return { ok: false, error: "Saved game is corrupted", state: null };
    }
    return { ok: true, error: null, state: valid };
  } catch {
    return { ok: false, error: "Saved game is corrupted", state: null };
  }
}
