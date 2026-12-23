/**
 * The ASCII engine shared by the hero portrait, figures, plates, the webcam
 * figure and the terminal's `portrait` command.
 *
 * An image is sampled onto a character grid (one cell per glyph, corrected
 * for the glyph's aspect ratio). Each cell keeps its luminance, alpha, colour
 * and a Sobel edge estimate. Rendering then picks a glyph per cell:
 *   - a density ramp for flat areas (sparse glyphs for dark, dense for light);
 *   - optionally a directional stroke ( | / - \ ) where an edge is strong,
 *     which keeps outlines (glasses, jaw, collar) legible at low resolution.
 */

/** Sparse to dense. Hand-tuned for IBM Plex Mono's glyph weights. */
export const RAMP = " .`'-:_,^=;><+!rc*/z?sLTv)J7(|Fi{C}fI31tlu[neoZ5Yxjya]2ESwqkP6h9d4VpOGbUAKXHm8RD#$Bg0MNWQ%&@";
/** Short ramp with clearly increasing ink per step: reads as tone, not noise.
 * Used for portraits and photos. */
export const RAMP_TONE = " .,:;-=+*cxoO8#%@";
export const RAMP_BLOCK = " ░▒▓█";
export const SCRAMBLE = "!<>-_\\/[]{}=+*^?#%01";

/** Width/height of one monospace cell at line-height 1. Plex Mono ≈ 0.6. */
export const CELL_ASPECT = 0.6;

export type AsciiGrid = {
  cols: number;
  rows: number;
  lum: Float32Array; // 0..1, contrast-normalised
  alpha: Float32Array; // 0..1
  rgb: Uint8ClampedArray; // r,g,b per cell
  edge: Float32Array; // 0..1 magnitude
  angle: Float32Array; // radians
  /** Local detail: luminance minus its neighbourhood mean (−1..1). */
  detail: Float32Array;
};

const imageCache = new Map<string, Promise<HTMLImageElement>>();

export function loadImage(src: string): Promise<HTMLImageElement> {
  let p = imageCache.get(src);
  if (!p) {
    p = new Promise((resolve, reject) => {
      const img = new Image();
      img.decoding = "async";
      img.onload = () => resolve(img);
      img.onerror = () => reject(new Error(`could not load ${src}`));
      img.src = src;
    });
    imageCache.set(src, p);
  }
  return p;
}

export type Crop = { sx: number; sy: number; sw: number; sh: number };

/** Crop that fills a target aspect ratio (like object-fit: cover). */
export function coverCrop(w: number, h: number, targetAspect: number, focusY = 0.5): Crop {
  const a = w / h;
  if (a > targetAspect) {
    const sw = h * targetAspect;
    return { sx: (w - sw) / 2, sy: 0, sw, sh: h };
  }
  const sh = w / targetAspect;
  return { sx: 0, sy: Math.max(0, Math.min(h - sh, (h - sh) * focusY)), sw: w, sh };
}

/** Bounding box of the opaque pixels (for transparent cutouts), padded a
 * little. Images without transparency return the full frame. */
export function alphaBBox(img: HTMLImageElement, pad = 0.02): Crop {
  const w = img.naturalWidth, h = img.naturalHeight;
  const s = Math.min(1, 256 / Math.max(w, h));
  const cw = Math.max(1, Math.round(w * s)), ch = Math.max(1, Math.round(h * s));
  const ctx = scratchCtx(cw, ch);
  ctx.clearRect(0, 0, cw, ch);
  ctx.drawImage(img, 0, 0, cw, ch);
  const d = ctx.getImageData(0, 0, cw, ch).data;
  let x0 = cw, y0 = ch, x1 = -1, y1 = -1;
  for (let y = 0; y < ch; y++)
    for (let x = 0; x < cw; x++)
      if (d[(y * cw + x) * 4 + 3] > 128) {
        if (x < x0) x0 = x;
        if (x > x1) x1 = x;
        if (y < y0) y0 = y;
        if (y > y1) y1 = y;
      }
  if (x1 < 0) return { sx: 0, sy: 0, sw: w, sh: h };
  const px = pad * cw, py = pad * ch;
  x0 = Math.max(0, x0 - px); y0 = Math.max(0, y0 - py);
  x1 = Math.min(cw - 1, x1 + px); y1 = Math.min(ch - 1, y1 + py);
  return { sx: x0 / s, sy: y0 / s, sw: (x1 - x0 + 1) / s, sh: (y1 - y0 + 1) / s };
}

/** Rows that keep the image's proportions for a given column count. */
export function rowsFor(cols: number, aspect: number) {
  return Math.max(1, Math.round((cols / aspect) * CELL_ASPECT));
}

let scratch: HTMLCanvasElement | null = null;
function scratchCtx(w: number, h: number) {
  if (!scratch) scratch = document.createElement("canvas");
  scratch.width = w;
  scratch.height = h;
  return scratch.getContext("2d", { willReadFrequently: true })!;
}

/**
 * Sample any drawable (image, video, canvas) onto a cols×rows grid.
 * Drawn at 2× the grid so the edge filter has sub-cell detail, then pooled.
 */
export function sampleGrid(
  source: CanvasImageSource,
  srcW: number,
  srcH: number,
  cols: number,
  rows: number,
  crop: Crop = { sx: 0, sy: 0, sw: srcW, sh: srcH },
  opts: { mirror?: boolean; gamma?: number; localContrast?: number; lift?: number } = {},
): AsciiGrid {
  const W = cols * 2;
  const H = rows * 2;
  const ctx = scratchCtx(W, H);
  ctx.clearRect(0, 0, W, H);
  ctx.save();
  if (opts.mirror) {
    ctx.translate(W, 0);
    ctx.scale(-1, 1);
  }
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(source, crop.sx, crop.sy, crop.sw, crop.sh, 0, 0, W, H);
  ctx.restore();
  const d = ctx.getImageData(0, 0, W, H).data;

  // Luminance at 2×, for the edge pass.
  const L = new Float32Array(W * H);
  for (let i = 0; i < W * H; i++) L[i] = (0.2126 * d[i * 4] + 0.7152 * d[i * 4 + 1] + 0.0722 * d[i * 4 + 2]) / 255;

  const n = cols * rows;
  const lum = new Float32Array(n);
  const alpha = new Float32Array(n);
  const rgb = new Uint8ClampedArray(n * 3);
  const edge = new Float32Array(n);
  const angle = new Float32Array(n);

  for (let y = 0; y < rows; y++) {
    for (let x = 0; x < cols; x++) {
      let r = 0, g = 0, b = 0, a = 0, l = 0;
      for (let dy = 0; dy < 2; dy++)
        for (let dx = 0; dx < 2; dx++) {
          const p = (y * 2 + dy) * W + (x * 2 + dx);
          const pa = d[p * 4 + 3] / 255;
          r += d[p * 4] * pa;
          g += d[p * 4 + 1] * pa;
          b += d[p * 4 + 2] * pa;
          a += pa;
          l += L[p] * pa;
        }
      const c = y * cols + x;
      alpha[c] = a / 4;
      const k = a > 0 ? 1 / a : 0;
      lum[c] = l * k;
      rgb[c * 3] = r * k;
      rgb[c * 3 + 1] = g * k;
      rgb[c * 3 + 2] = b * k;

      // Sobel on the 2× luminance around this cell's centre.
      const cx = x * 2 + 1, cy = y * 2 + 1;
      if (cx > 0 && cy > 0 && cx < W - 1 && cy < H - 1) {
        const at = (xx: number, yy: number) => L[yy * W + xx];
        const gx = -at(cx - 1, cy - 1) - 2 * at(cx - 1, cy) - at(cx - 1, cy + 1) + at(cx + 1, cy - 1) + 2 * at(cx + 1, cy) + at(cx + 1, cy + 1);
        const gy = -at(cx - 1, cy - 1) - 2 * at(cx, cy - 1) - at(cx + 1, cy - 1) + at(cx - 1, cy + 1) + 2 * at(cx, cy + 1) + at(cx + 1, cy + 1);
        edge[c] = Math.min(1, Math.hypot(gx, gy) * 1.4);
        angle[c] = Math.atan2(gy, gx);
      }
    }
  }

  // Contrast-normalise over the visible cells (2nd–98th percentile), then gamma.
  const vis: number[] = [];
  for (let i = 0; i < n; i++) if (alpha[i] > 0.5) vis.push(lum[i]);
  if (vis.length > 16) {
    vis.sort((p, q) => p - q);
    const lo = vis[Math.floor(vis.length * 0.02)];
    const hi = vis[Math.floor(vis.length * 0.98)];
    const span = Math.max(0.04, hi - lo);
    const gamma = opts.gamma ?? 0.8;
    for (let i = 0; i < n; i++) lum[i] = Math.pow(Math.min(1, Math.max(0, (lum[i] - lo) / span)), gamma);
  }

  // Local contrast: push each cell away from its neighbourhood mean, so
  // features (eyes, glasses, mouth) separate from the skin around them even
  // when the whole face is darker than the clothes.
  const k = opts.localContrast ?? 0;
  // `lift` raises the darkest tones (helps faces darker than their clothes).
  const lift = opts.lift ?? 0;
  const detail = new Float32Array(n);
  {
    const r = Math.max(2, Math.round(cols / 14));
    const blur = new Float32Array(n);
    const tmp = new Float32Array(n);
    for (let y = 0; y < rows; y++) {
      let acc = 0, cnt = 0;
      for (let x = 0; x <= Math.min(r, cols - 1); x++) {
        acc += lum[y * cols + x];
        cnt++;
      }
      for (let x = 0; x < cols; x++) {
        tmp[y * cols + x] = acc / cnt;
        const add = x + r + 1, sub = x - r;
        if (add < cols) {
          acc += lum[y * cols + add];
          cnt++;
        }
        if (sub >= 0) {
          acc -= lum[y * cols + sub];
          cnt--;
        }
      }
    }
    for (let x = 0; x < cols; x++) {
      let acc = 0, cnt = 0;
      for (let y = 0; y <= Math.min(r, rows - 1); y++) {
        acc += tmp[y * cols + x];
        cnt++;
      }
      for (let y = 0; y < rows; y++) {
        blur[y * cols + x] = acc / cnt;
        const add = y + r + 1, sub = y - r;
        if (add < rows) {
          acc += tmp[add * cols + x];
          cnt++;
        }
        if (sub >= 0) {
          acc -= tmp[sub * cols + x];
          cnt--;
        }
      }
    }
    for (let i = 0; i < n; i++) {
      detail[i] = lum[i] - blur[i];
      if (k > 0 && alpha[i] >= 0.5) lum[i] = Math.min(1, Math.max(0, lift + lum[i] * (1 - lift) + detail[i] * k));
    }
  }

  return { cols, rows, lum, alpha, rgb, edge, angle, detail };
}

/** Directional stroke for an edge angle (gradient direction → stroke along the edge). */
function strokeFor(a: number) {
  let t = ((a + Math.PI / 2) * 180) / Math.PI; // edge tangent
  t = ((t % 180) + 180) % 180;
  if (t < 22.5 || t >= 157.5) return "-";
  if (t < 67.5) return "\\";
  if (t < 112.5) return "|";
  return "/";
}

export type GlyphOpts = {
  ramp?: string;
  /** Light ink on dark paper (true) or dark ink on light paper (false). */
  lightOnDark?: boolean;
  edges?: boolean;
  edgeThreshold?: number;
  /** Tones below this (after mapping) print as blank space: clears haze. */
  floor?: number;
  /** "tone": density follows brightness. "sketch": density follows local
   * detail, so flat areas (walls, sky) go blank and outlines, faces and
   * folds are drawn, like a pencil sketch. Better for people in rooms. */
  mode?: "tone" | "sketch";
};

/** The glyph for one cell. `bias` nudges density (used for ripples). */
export function glyphAt(g: AsciiGrid, i: number, o: GlyphOpts = {}, bias = 0): string {
  if (g.alpha[i] < 0.5) return " ";
  const ramp = o.ramp ?? RAMP;
  if (o.mode === "sketch") {
    // detail magnitude plus edges, with a little tone so dark masses keep weight
    const dark = o.lightOnDark === false ? g.lum[i] : 1 - g.lum[i];
    let v = Math.abs(g.detail[i]) * 2.6 + g.edge[i] * 0.55 + dark * 0.12 + bias;
    if (v < 0.16) return " ";
    if (g.edge[i] > 0.62 && bias === 0) return strokeFor(g.angle[i]);
    v = Math.min(1, v);
    return ramp[Math.min(ramp.length - 1, Math.floor(v * (ramp.length - 1) + 0.5))];
  }
  if (o.edges !== false && g.edge[i] > (o.edgeThreshold ?? 0.42) && bias === 0) return strokeFor(g.angle[i]);
  let v = o.lightOnDark === false ? 1 - g.lum[i] : g.lum[i];
  v = Math.min(1, Math.max(0, v + bias));
  if (o.floor && v < o.floor) return " ";
  return ramp[Math.min(ramp.length - 1, Math.floor(v * (ramp.length - 1) + 0.5))];
}

/** Plain-text rendering, e.g. for the clipboard or a .txt download. */
export function gridToText(g: AsciiGrid, o: GlyphOpts = {}): string {
  const lines: string[] = [];
  for (let y = 0; y < g.rows; y++) {
    let s = "";
    for (let x = 0; x < g.cols; x++) s += glyphAt(g, y * g.cols + x, o);
    lines.push(s.replace(/\s+$/, ""));
  }
  while (lines.length && !lines[0]) lines.shift();
  while (lines.length && !lines[lines.length - 1]) lines.pop();
  return lines.join("\n");
}

/** Convenience: an image URL straight to ASCII text. */
export async function imageToAscii(src: string, cols: number, o: GlyphOpts = {}): Promise<string> {
  const img = await loadImage(src);
  const crop = alphaBBox(img);
  const g = sampleGrid(img, img.naturalWidth, img.naturalHeight, cols, rowsFor(cols, crop.sw / crop.sh), crop, { localContrast: 1.1, lift: 0.25 });
  return gridToText(g, { lightOnDark: true, ramp: RAMP_TONE, edgeThreshold: 0.8, ...o });
}

export function cssVar(name: string, fallback: string) {
  if (typeof document === "undefined") return fallback;
  return getComputedStyle(document.documentElement).getPropertyValue(name).trim() || fallback;
}

/** The mono font stack as a canvas `font` family. */
export function monoFamily() {
  const v = cssVar("--font-mono", "");
  return v ? `${v}, ui-monospace, monospace` : "ui-monospace, monospace";
}

export function downloadText(name: string, text: string) {
  const url = URL.createObjectURL(new Blob([text], { type: "text/plain;charset=utf-8" }));
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
