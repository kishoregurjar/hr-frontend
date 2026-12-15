export const EMPTY = 0;
export const X2 = -1;

// Encodes "+n" wildcard tiles cleanly as negative integers <= -2 (-2 => +1, -4 => +3)
export function encodePlusWildcard(n) {
  const amt = Math.max(1, Math.floor(Number(n) || 1));
  return -(1 + amt);
}

export function isWildcard(value) {
  return Number.isInteger(value) && value < 0;
}

export function isX2Wildcard(value) {
  return value === X2;
}

export function isPlusWildcard(value) {
  return Number.isInteger(value) && value <= -2;
}

export function getPlusWildcardAmount(value) {
  return isPlusWildcard(value) ? Math.abs(value) - 1 : 0;
}

export function formatTileLabel(value) {
  if (value === EMPTY) return "";
  if (value === X2) return "×2";
  if (isPlusWildcard(value)) return `+${getPlusWildcardAmount(value)}`;
  return String(value);
}

export const TILE_STYLES = Object.freeze({
  1: Object.freeze({ bg: "#F9E27A", edge: "#DFC347", text: "#705600" }),
  2: Object.freeze({ bg: "#D4EB8C", edge: "#B0CC59", text: "#264819" }),
  4: Object.freeze({ bg: "#FFD395", edge: "#E4AC5D", text: "#7A4500" }),
  8: Object.freeze({ bg: "#A4E5CB", edge: "#72C6A5", text: "#15553E" }),
  16: Object.freeze({ bg: "#BFE0FA", edge: "#8BBCE6", text: "#14497A" }),
  32: Object.freeze({ bg: "#D9CCF5", edge: "#B39EE3", text: "#43287B" }),
  64: Object.freeze({ bg: "#FAC8D8", edge: "#DF98AF", text: "#7A1F42" }),
});

const HIGH_VALUE_PALETTE = Object.freeze([
  Object.freeze({ bg: "#FDE047", edge: "#CA8A04", text: "#713F12" }), // 128
  Object.freeze({ bg: "#6EE7B7", edge: "#059669", text: "#064E3B" }), // 256
  Object.freeze({ bg: "#93C5FD", edge: "#2563EB", text: "#1E3A8A" }), // 512
  Object.freeze({ bg: "#FCA5A5", edge: "#DC2626", text: "#7F1D1D" }), // 1024+
]);

const WILDCARD_X2_STYLE = Object.freeze({
  bg: "#FEF08A",
  edge: "#CA8A04",
  text: "#713F12",
});

const WILDCARD_PLUS_STYLE = Object.freeze({
  bg: "#E9D5FF",
  edge: "#9333EA",
  text: "#581C87",
});

export function getTileStyle(value) {
  if (value === X2) return WILDCARD_X2_STYLE;
  if (isPlusWildcard(value)) return WILDCARD_PLUS_STYLE;
  if (TILE_STYLES[value]) return TILE_STYLES[value];

  const exp = value > 64 ? Math.max(0, Math.round(Math.log2(value)) - 7) : 0;
  return HIGH_VALUE_PALETTE[Math.abs(exp) % HIGH_VALUE_PALETTE.length];
}
