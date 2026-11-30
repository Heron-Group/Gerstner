import type { OKLCH } from './types';

export type OKLab = { L: number; a: number; b: number };
export type RGB = { r: number; g: number; b: number }; // gamma-encoded sRGB, 0–1

const DEG = Math.PI / 180;

export function oklchToOklab({ l, c, h }: OKLCH): OKLab {
  return { L: l, a: c * Math.cos(h * DEG), b: c * Math.sin(h * DEG) };
}

export function oklabToOklch({ L, a, b }: OKLab): OKLCH {
  const c = Math.sqrt(a * a + b * b);
  let h = Math.atan2(b, a) / DEG;
  if (h < 0) h += 360;
  return { l: L, c, h: c < 1e-6 ? 0 : h };
}

function oklabToLinearSrgb({ L, a, b }: OKLab): RGB {
  const l_ = L + 0.3963377774 * a + 0.2158037573 * b;
  const m_ = L - 0.1055613458 * a - 0.0638541728 * b;
  const s_ = L - 0.0894841775 * a - 1.291485548 * b;
  const l = l_ ** 3;
  const m = m_ ** 3;
  const s = s_ ** 3;
  return {
    r: 4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
    g: -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
    b: -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s,
  };
}

function linearSrgbToOklab({ r, g, b }: RGB): OKLab {
  const l = Math.cbrt(0.4122214708 * r + 0.5363137922 * g + 0.0514459929 * b);
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  return {
    L: 0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s,
    a: 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s,
    b: 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s,
  };
}

const encode = (x: number) => (x <= 0.0031308 ? 12.92 * x : 1.055 * x ** (1 / 2.4) - 0.055);
const decode = (x: number) => (x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4);

const EPS = 1e-4;
function inGamut({ r, g, b }: RGB) {
  return r >= -EPS && r <= 1 + EPS && g >= -EPS && g <= 1 + EPS && b >= -EPS && b <= 1 + EPS;
}

const clamp01 = (x: number) => Math.min(1, Math.max(0, x));

/**
 * Map an OKLCH colour into sRGB by reducing chroma (keeping lightness and hue),
 * then clamping any rounding residue. Returns the colour actually displayed.
 */
export function toDisplayable(col: OKLCH): OKLCH {
  const l = clamp01(col.l);
  if (inGamut(oklabToLinearSrgb(oklchToOklab({ ...col, l })))) return { ...col, l };
  let lo = 0;
  let hi = col.c;
  for (let i = 0; i < 24; i++) {
    const mid = (lo + hi) / 2;
    if (inGamut(oklabToLinearSrgb(oklchToOklab({ l, c: mid, h: col.h })))) lo = mid;
    else hi = mid;
  }
  return { l, c: lo, h: col.h };
}

export function oklchToRgb(col: OKLCH): RGB {
  const lin = oklabToLinearSrgb(oklchToOklab(toDisplayable(col)));
  return { r: clamp01(encode(lin.r)), g: clamp01(encode(lin.g)), b: clamp01(encode(lin.b)) };
}

export function oklchToHex(col: OKLCH): string {
  const { r, g, b } = oklchToRgb(col);
  const h = (x: number) => Math.round(x * 255).toString(16).padStart(2, '0');
  return `#${h(r)}${h(g)}${h(b)}`;
}

/** Parse #rgb or #rrggbb. Returns null when the text isn't a hex colour. */
export function hexToOklch(hex: string): OKLCH | null {
  let s = hex.trim().replace(/^#/, '');
  if (/^[0-9a-f]{3}$/i.test(s)) s = s.split('').map((ch) => ch + ch).join('');
  if (!/^[0-9a-f]{6}$/i.test(s)) return null;
  const n = parseInt(s, 16);
  const rgb = { r: decode(((n >> 16) & 255) / 255), g: decode(((n >> 8) & 255) / 255), b: decode((n & 255) / 255) };
  return oklabToOklch(linearSrgbToOklab(rgb));
}

/** ΔE_OK: Euclidean distance in OKLab, measured on the colours as displayed. */
export function deltaEOK(x: OKLCH, y: OKLCH): number {
  const p = oklchToOklab(toDisplayable(x));
  const q = oklchToOklab(toDisplayable(y));
  return Math.hypot(p.L - q.L, p.a - q.a, p.b - q.b);
}

/** Relative luminance-ish check for picking a readable label colour. */
export function isLight(col: OKLCH): boolean {
  return toDisplayable(col).l > 0.62;
}

export function formatOklch({ l, c, h }: OKLCH): string {
  return `L ${l.toFixed(2)} · C ${c.toFixed(3)} · H ${Math.round(h)}°`;
}
