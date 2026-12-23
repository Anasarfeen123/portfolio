"use client";

import { useEffect, useRef } from "react";
import { getPhase } from "@/lib/boot";

type P = { x: number; y: number };
type Rect = { x: number; y: number; w: number; h: number };

const PANEL = 32; // top bar height
const CELL = 20; // planning grid
const CLEAR = 38; // rover radius plus a margin
const RAYS = 15; // same count as the real rover's lidar
const SPREAD = Math.PI * 0.9;
const RANGE = 260;

const BOXES = ["#e3b27a", "#cf9160", "#a9c4ae", "#d9cfae", "#b97a52"];
const C = { rover: "#ff7043", roverDark: "#d9532a", dark: "#12292e" };
/** The floor's own colours come from CSS, with the rest of the palette. */
const FLOOR = ["floor", "joint", "paint", "floor-shadow", "shelf", "steel", "ray"] as const;
type Colours = Record<(typeof FLOOR)[number], string>;

/** How each row of shelves splits its width, so the aisles don't line up. */
const SPLITS: Record<number, number[][]> = {
  1: [[1]],
  2: [[0.42, 0.58], [0.64, 0.36], [0.5, 0.5]],
  3: [[0.26, 0.44, 0.3], [0.42, 0.22, 0.36], [0.3, 0.3, 0.4], [0.24, 0.36, 0.4]],
};

/** Small seeded random, so the shelves are stocked the same way every visit. */
function rng(seed: number) {
  return () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}

function layoutShelves(W: number, H: number): Rect[] {
  const small = W < 720;
  const x0 = small ? 24 : Math.max(190, W * 0.14);
  const x1 = W - (small ? 24 : 190);
  const y0 = small ? 440 : 130;
  const y1 = H - (small ? 90 : 190);
  const shelves: Rect[] = [];
  for (let y = y0, row = 0; y + 46 <= y1; y += 158, row++) {
    const n = small ? 1 : x1 - x0 > 900 ? 3 : 2;
    const gap = 110;
    const shift = small && row % 2 ? 90 : 0;
    let x = x0 + shift;
    for (const part of SPLITS[n][row % SPLITS[n].length]) {
      const w = (x1 - x0 - gap * (n - 1)) * part;
      shelves.push({ x, y, w: w - (small ? 90 : 0), h: 46 });
      x += w + gap;
    }
  }
  return shelves;
}

/**
 * The live background: a warehouse seen from above, with a small rover in
 * it. Click the floor and it drives there. The route is a breadth-first search
 * over a grid, smoothed by line of sight; the lidar fan is ray-cast against
 * the shelves every frame. Left alone, the rover fetches boxes and stacks them
 * in the loading bay. With reduced motion it only jumps to where you click.
 */
export function Warehouse() {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const family = getComputedStyle(canvas).fontFamily;
    const floor = document.createElement("canvas");
    let W = 0, H = 0, dpr = 1;
    let shelves: Rect[] = [];
    const rover = { x: -1, y: -1, a: -0.5 };
    let path: P[] = [];
    let goal: P | null = null;
    let arrived = 0; // time of the last arrival
    let look: P | null = null;
    let c = {} as Colours;
    let bay: Rect | null = null;
    // Its day job: fetch a box from a shelf, take it to the bay, repeat.
    let job: "fetch" | "deliver" | null = null;
    let cargo: string | null = null;
    let stacked: string[] = [BOXES[0], BOXES[2], BOXES[1]];
    let rest = 0; // how long to wait before the next job
    let raf = 0;
    let last = 0;

    // The rover stays out from under the dock.
    const underIcons = (x: number, y: number) => (W < 720 ? y < 440 : x < 72 + CLEAR);

    const free = (x: number, y: number) =>
      !underIcons(x, y) &&
      x > CLEAR && x < W - CLEAR && y > PANEL + CLEAR && y < H - CLEAR &&
      !shelves.some((s) => x > s.x - CLEAR && x < s.x + s.w + CLEAR && y > s.y - CLEAR && y < s.y + s.h + CLEAR);

    const nearestFree = (p: P): P => {
      if (free(p.x, p.y)) return p;
      for (let r = 10; r < Math.max(W, H); r += 10)
        for (let k = 0; k < 24; k++) {
          const a = (k / 24) * Math.PI * 2;
          const q = { x: p.x + Math.cos(a) * r, y: p.y + Math.sin(a) * r };
          if (free(q.x, q.y)) return q;
        }
      return p;
    };

    const clearLine = (a: P, b: P) => {
      const n = Math.ceil(Math.hypot(b.x - a.x, b.y - a.y) / 8);
      for (let i = 0; i <= n; i++) if (!free(a.x + ((b.x - a.x) * i) / n, a.y + ((b.y - a.y) * i) / n)) return false;
      return true;
    };

    const plan = (from: P, to: P): P[] => {
      if (clearLine(from, to)) return [to];
      const cols = Math.ceil(W / CELL), rows = Math.ceil(H / CELL);
      const centre = (i: number): P => ({ x: ((i % cols) + 0.5) * CELL, y: (Math.floor(i / cols) + 0.5) * CELL });
      // Nearest open cell the point can reach in a straight line.
      const cellOf = (p: P) => {
        let best = -1, bd = Infinity;
        const cx = Math.floor(p.x / CELL), cy = Math.floor(p.y / CELL);
        for (let y = Math.max(0, cy - 3); y <= Math.min(rows - 1, cy + 3); y++)
          for (let x = Math.max(0, cx - 3); x <= Math.min(cols - 1, cx + 3); x++) {
            const c = centre(y * cols + x);
            const d = Math.hypot(c.x - p.x, c.y - p.y);
            if (d < bd && free(c.x, c.y)) {
              bd = d;
              best = y * cols + x;
            }
          }
        return best;
      };
      const start = cellOf(from), end = cellOf(to);
      if (start < 0 || end < 0) return [];
      const prev = new Int32Array(cols * rows).fill(-1);
      prev[start] = start;
      const queue = [start];
      for (let q = 0; q < queue.length && prev[end] < 0; q++) {
        const i = queue[q];
        const x = i % cols;
        for (const j of [i - cols, i + cols, x > 0 ? i - 1 : -1, x < cols - 1 ? i + 1 : -1]) {
          if (j < 0 || j >= prev.length || prev[j] >= 0) continue;
          const c = centre(j);
          if (!free(c.x, c.y)) continue;
          prev[j] = i;
          queue.push(j);
        }
      }
      if (prev[end] < 0) return [];
      const cells: P[] = [to];
      for (let i = end; i !== start; i = prev[i]) cells.unshift(centre(i));
      cells.unshift(centre(start));
      // Drop every waypoint that can be skipped in a straight line.
      const out: P[] = [];
      let at = from;
      for (let i = 0; i < cells.length; ) {
        let j = cells.length - 1;
        while (j > i && !clearLine(at, cells[j])) j--;
        at = cells[j];
        out.push(at);
        i = j + 1;
      }
      return out;
    };

    const drive = (to: P, as: typeof job = null) => {
      job = as;
      goal = nearestFree(to);
      path = plan(rover, goal);
      arrived = 0;
      if (reduced) {
        Object.assign(rover, goal);
        path = [];
        draw(0);
      }
    };

    const nextJob = () => {
      if (cargo && bay) return drive({ x: bay.x + bay.w / 2, y: bay.y - 6 }, "deliver");
      const s = shelves[Math.floor(Math.random() * shelves.length)];
      if (!s) return drive({ x: Math.random() * W, y: Math.random() * H });
      drive({ x: s.x + 30 + Math.random() * (s.w - 60), y: s.y + s.h + CLEAR + 4 }, bay ? "fetch" : null);
    };

    const finish = (now: number) => {
      arrived = now;
      rest = job ? 1100 : 5000;
      if (job === "fetch") cargo = BOXES[Math.floor(Math.random() * BOXES.length)];
      if (job === "deliver" && cargo) {
        if (stacked.length === 8) stacked = []; // the truck has been
        stacked.push(cargo);
        cargo = null;
      }
    };

    const box = (g: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, colour: string) => {
      g.fillStyle = colour;
      g.fillRect(x, y, w, h);
      g.fillStyle = "rgba(18, 41, 46, 0.18)";
      g.fillRect(x, y + h - 4, w, 4);
      g.fillRect(x + w / 2 - 2, y, 4, h - 4);
      if (w > 24) {
        g.fillStyle = "rgba(255, 250, 238, 0.85)";
        g.fillRect(x + 4, y + 5, 7, 5);
      }
    };

    const cast = (a: number) => {
      const dx = Math.cos(a), dy = Math.sin(a);
      let t = RANGE;
      const hit = (r: Rect) => {
        const tx1 = (r.x - rover.x) / dx, tx2 = (r.x + r.w - rover.x) / dx;
        const ty1 = (r.y - rover.y) / dy, ty2 = (r.y + r.h - rover.y) / dy;
        const near = Math.max(Math.min(tx1, tx2), Math.min(ty1, ty2));
        const far = Math.min(Math.max(tx1, tx2), Math.max(ty1, ty2));
        if (near > 0 && near < far) t = Math.min(t, near);
      };
      shelves.forEach(hit);
      if (dx > 0) t = Math.min(t, (W - rover.x) / dx);
      if (dx < 0) t = Math.min(t, -rover.x / dx);
      if (dy > 0) t = Math.min(t, (H - rover.y) / dy);
      if (dy < 0) t = Math.min(t, (PANEL - rover.y) / dy);
      return { x: rover.x + dx * t, y: rover.y + dy * t, hit: t < RANGE - 1 };
    };

    const paintFloor = () => {
      floor.width = canvas.width;
      floor.height = canvas.height;
      const f = floor.getContext("2d")!;
      f.scale(dpr, dpr);
      const css = getComputedStyle(canvas);
      c = Object.fromEntries(FLOOR.map((k) => [k, css.getPropertyValue(`--${k}`).trim()])) as Colours;
      f.fillStyle = c.floor;
      f.fillRect(0, 0, W, H);
      f.fillStyle = c.joint;
      for (let x = 160; x < W; x += 160) f.fillRect(x, 0, 2, H);
      for (let y = PANEL + 160; y < H; y += 160) f.fillRect(0, y, W, 2);

      const small = W < 720;
      const right = W - (small ? 24 : 190);
      // Lanes between the rows, and a letter for each row.
      const rows = [...new Set(shelves.map((s) => s.y))];
      f.strokeStyle = c.paint;
      f.lineWidth = 3;
      f.setLineDash([22, 20]);
      f.beginPath();
      for (const y of rows.slice(0, -1)) {
        f.moveTo(small ? 24 : shelves[0].x, y + 102);
        f.lineTo(right, y + 102);
      }
      f.stroke();
      f.setLineDash([]);
      if (!small) {
        f.fillStyle = c.paint;
        f.textAlign = "center";
        f.font = `700 34px ${family}`;
        rows.forEach((y, i) => f.fillText(String.fromCharCode(65 + i), shelves[0].x - 34, y + 35));
      }

      if (bay) {
        // Striped border, then the bay itself.
        f.save();
        f.beginPath();
        f.rect(bay.x - 9, bay.y - 9, bay.w + 18, bay.h + 18);
        f.rect(bay.x, bay.y, bay.w, bay.h);
        f.clip("evenodd");
        f.fillStyle = "#ffd766";
        f.fillRect(bay.x - 9, bay.y - 9, bay.w + 18, bay.h + 18);
        f.fillStyle = C.dark;
        for (let x = bay.x - 160; x < bay.x + bay.w + 20; x += 22) {
          f.beginPath();
          f.moveTo(x, bay.y + bay.h + 10);
          f.lineTo(x + 11, bay.y + bay.h + 10);
          f.lineTo(x + 151, bay.y - 30);
          f.lineTo(x + 140, bay.y - 30);
          f.fill();
        }
        f.restore();
        f.textAlign = "left";
        f.fillStyle = c.steel;
        f.font = `500 14px ${family}`;
        f.fillText("Click the floor to drive the rover", bay.x - 9, bay.y + bay.h + 31);
      }

      const rand = rng(7);
      for (const s of shelves) {
        f.fillStyle = c["floor-shadow"];
        f.fillRect(s.x + 6, s.y + 9, s.w, s.h);
        f.fillStyle = c.shelf;
        f.beginPath();
        f.roundRect(s.x, s.y, s.w, s.h, 3);
        f.fill();
        // Bays of roughly equal width between steel uprights.
        const n = Math.max(1, Math.round(s.w / 116));
        const span = (s.w - 4) / n;
        for (let i = 0; i < n; i++) {
          const end = s.x + 4 + (i + 1) * span - 5;
          for (let x = s.x + 8 + i * span; x < end - 14; ) {
            const w = Math.min(end - x, 18 + Math.floor(rand() * 26));
            const kind = rand();
            const h = 26 + Math.floor(rand() * 10);
            const colour = BOXES[Math.floor(rand() * BOXES.length)];
            if (kind > 0.9 && w > 26) {
              f.fillStyle = "#5fa9a6";
              f.beginPath();
              f.arc(x + 14, s.y + 22, 13, 0, 7);
              f.fill();
              f.fillStyle = "rgba(18, 41, 46, 0.3)";
              f.beginPath();
              f.arc(x + 14, s.y + 22, 8, 0, 7);
              f.fill();
            } else if (kind > 0.14 && w > 11) box(f, x, s.y + 6, w, h, colour);
            x += w + 3;
          }
        }
        f.fillStyle = c.steel;
        for (let i = 0; i <= n; i++) f.fillRect(s.x + i * span, s.y - 2, 4, s.h + 4);
      }
    };

    const draw = (now: number) => {
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.drawImage(floor, 0, 0);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      // Lidar.
      const hits = Array.from({ length: RAYS }, (_, i) => cast(rover.a - SPREAD / 2 + (SPREAD * i) / (RAYS - 1) + 1e-4));
      stacked.forEach((colour, i) => bay && box(ctx, bay.x + 9 + (i % 4) * 39, bay.y + 10 + Math.floor(i / 4) * 41, 35, 36, colour));

      ctx.strokeStyle = `rgba(${c.ray}, 0.4)`;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      for (const h of hits) {
        ctx.moveTo(rover.x, rover.y);
        ctx.lineTo(h.x, h.y);
      }
      ctx.stroke();
      ctx.fillStyle = `rgb(${c.ray})`;
      for (const h of hits)
        if (h.hit) {
          ctx.beginPath();
          ctx.arc(h.x, h.y, 3.5, 0, 7);
          ctx.fill();
        }

      if (goal && !arrived) {
        ctx.strokeStyle = `rgb(${c.ray})`;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(goal.x, goal.y, 12 + (reduced ? 0 : Math.sin(now / 220) * 3), 0, 7);
        ctx.stroke();
        ctx.fillStyle = `rgb(${c.ray})`;
        ctx.beginPath();
        ctx.arc(goal.x, goal.y, 4, 0, 7);
        ctx.fill();
      }

      // Rover. The body turns with the heading; the face stays upright.
      const happy = arrived > 0 && job !== "fetch" && now - arrived < 1600;
      const hop = happy && !reduced ? Math.abs(Math.sin((now - arrived) / 130)) * 9 * (1 - (now - arrived) / 1600) : 0;
      ctx.fillStyle = "rgba(10, 32, 36, 0.35)";
      ctx.beginPath();
      ctx.ellipse(rover.x + 4, rover.y + 7, 31, 29, 0, 0, 7);
      ctx.fill();
      ctx.save();
      ctx.translate(rover.x, rover.y - hop);
      ctx.save();
      ctx.rotate(rover.a);
      if (cargo) box(ctx, -51, -15, 24, 30, cargo);
      ctx.fillStyle = C.dark;
      for (const [x, y] of [[-24, -31], [5, -31], [-24, 21], [5, 21]]) {
        ctx.beginPath();
        ctx.roundRect(x, y, 19, 10, 4);
        ctx.fill();
      }
      ctx.fillStyle = C.roverDark;
      ctx.beginPath();
      ctx.roundRect(-28, -25, 56, 50, 15);
      ctx.fill();
      ctx.fillStyle = C.rover;
      ctx.beginPath();
      ctx.roundRect(-25, -25, 53, 46, 14);
      ctx.fill();
      ctx.restore();

      const target = goal && !arrived ? goal : look;
      const la = target ? Math.atan2(target.y - rover.y, target.x - rover.x) : rover.a;
      ctx.strokeStyle = C.dark;
      ctx.lineCap = "round";
      ctx.lineWidth = 3.5;
      for (const ex of [-11, 11]) {
        if (happy) {
          ctx.beginPath();
          ctx.arc(ex, 0, 6.5, Math.PI * 1.1, Math.PI * 1.9);
          ctx.stroke();
          continue;
        }
        const blink = !reduced && now % 4200 < 130;
        ctx.fillStyle = "#fff";
        ctx.beginPath();
        ctx.ellipse(ex, -3, 9, blink ? 1.5 : 10, 0, 0, 7);
        ctx.fill();
        if (blink) continue;
        ctx.fillStyle = C.dark;
        ctx.beginPath();
        ctx.arc(ex + Math.cos(la) * 4, -3 + Math.sin(la) * 4.5, 4.6, 0, 7);
        ctx.fill();
      }
      ctx.restore();
    };

    const step = (now: number) => {
      raf = requestAnimationFrame(step);
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      if (getPhase() !== "desktop") return; // hidden behind the boot screen
      if (path.length) {
        const t = path[0];
        const dx = t.x - rover.x, dy = t.y - rover.y;
        const dist = Math.hypot(dx, dy);
        const turn = Math.atan2(Math.sin(Math.atan2(dy, dx) - rover.a), Math.cos(Math.atan2(dy, dx) - rover.a));
        const facing = Math.abs(turn);
        rover.a += Math.sign(turn) * Math.min(facing, 4 * dt);
        // Turn on the spot first, so corners are never cut into a shelf.
        if (facing < 0.25) {
          const d = Math.min(dist, 190 * dt);
          rover.x += (dx / (dist || 1)) * d;
          rover.y += (dy / (dist || 1)) * d;
        }
        if (dist < 3) {
          path.shift();
          if (!path.length) finish(now);
        }
      } else if (!arrived || now - arrived > rest) {
        nextJob();
        if (!path.length) finish(now); // no way there: try something else later
      }
      draw(now);
    };

    const resize = () => {
      dpr = Math.min(2, window.devicePixelRatio || 1);
      W = canvas.clientWidth;
      H = canvas.clientHeight;
      canvas.width = W * dpr;
      canvas.height = H * dpr;
      shelves = layoutShelves(W, H);
      bay = W >= 1000 && H >= 620 ? { x: W - 360, y: H - 152, w: 170, h: 92 } : null;
      Object.assign(rover, nearestFree(rover.x < 0 ? { x: W * (W < 720 ? 0.5 : 0.25), y: H * 0.72 } : rover));
      paintFloor();
      if (goal) drive(goal, job);
      draw(performance.now());
    };

    const repaint = () => {
      paintFloor();
      draw(performance.now());
    };
    const onClick = (e: MouseEvent) => drive({ x: e.clientX, y: e.clientY });
    const onMove = (e: PointerEvent) => {
      look = { x: e.clientX, y: e.clientY };
    };

    resize();
    document.fonts.ready.then(repaint);
    if (!reduced) {
      drive({ x: W * 0.62, y: H * 0.45 });
      raf = requestAnimationFrame(step);
    }
    canvas.addEventListener("click", onClick);
    window.addEventListener("pointermove", onMove, { passive: true });
    window.addEventListener("resize", resize);
    return () => {
      cancelAnimationFrame(raf);
      canvas.removeEventListener("click", onClick);
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("resize", resize);
    };
  }, []);

  return <canvas ref={ref} className="wallpaper" aria-hidden="true" />;
}
