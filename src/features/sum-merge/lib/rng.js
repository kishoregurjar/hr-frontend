export function mulberry32(seed) {
  let state = Number(seed) >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function hashString(input) {
  const str = String(input || "");
  let hash = 2166136261 >>> 0;
  for (let i = 0; i < str.length; i++) {
    hash ^= str.charCodeAt(i);
    hash = Math.imul(hash, 16777619) >>> 0;
  }
  return hash >>> 0 || 1;
}

export function getDailyUtcDateKey(date = new Date()) {
  const d = date instanceof Date ? date : new Date(date);
  const year = d.getUTCFullYear();
  const month = String(d.getUTCMonth() + 1).padStart(2, "0");
  const day = String(d.getUTCDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function getLevelSeed(difficulty, levelNumber) {
  return hashString(`sum-merge:${difficulty}:level:${levelNumber}`);
}

export function getDailySeed(date = new Date()) {
  return hashString(`sum-merge:daily:${getDailyUtcDateKey(date)}`);
}

export function createSessionSalt(context = "") {
  let randomPart = 0;
  if (typeof globalThis !== "undefined" && globalThis.crypto?.getRandomValues) {
    const buf = new Uint32Array(1);
    globalThis.crypto.getRandomValues(buf);
    randomPart = buf[0] >>> 0;
  } else {
    randomPart = Math.floor(Math.random() * 0xffffffff) >>> 0;
  }
  const timePart = (Date.now() ^ Math.floor(performance?.now?.() || 0)) >>> 0;
  const ctxPart = context ? hashString(context) : 0;
  return (randomPart ^ timePart ^ ctxPart ^ 0x9e3779b9) >>> 0 || 1;
}
