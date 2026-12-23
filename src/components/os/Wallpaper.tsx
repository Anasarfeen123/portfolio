"use client";

import { useEffect, useId, useRef, useSyncExternalStore } from "react";
import { getWallpaper, subscribeSettings, type Wallpaper as Id } from "@/lib/settings";
import { Warehouse } from "./Warehouse";

/** The desktop background. All but the live one are drawings, in colours set
 * by CSS. The rover's eyes follow the pointer. */
export function Wallpaper() {
  const id = useSyncExternalStore(subscribeSettings, getWallpaper, () => "rover" as const);
  const ref = useRef<HTMLDivElement>(null);
  const live = id === "warehouse";

  useEffect(() => {
    if (live || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const onMove = (e: PointerEvent) => {
      for (const p of ref.current?.querySelectorAll<SVGCircleElement>(".pupil") ?? []) {
        // From the white of the eye, which stays put while the pupil moves.
        const eye = p.previousElementSibling!.getBoundingClientRect();
        const r = Number(p.getAttribute("r"));
        const dx = e.clientX - eye.x - eye.width / 2, dy = e.clientY - eye.y - eye.height / 2;
        const d = Math.hypot(dx, dy) || 1;
        const reach = Math.min(1, d / 120) * r * 0.7;
        p.style.transform = `translate(${(dx / d) * reach}px, ${(dy / d) * reach}px)`;
      }
    };
    window.addEventListener("pointermove", onMove, { passive: true });
    return () => window.removeEventListener("pointermove", onMove);
  }, [live]);

  return live ? (
    <Warehouse />
  ) : (
    <div ref={ref} className="wallpaper">
      <Drawing id={id} />
    </div>
  );
}

/** One wallpaper as a picture; also used for the previews in Settings. */
export function Drawing({ id }: { id: Exclude<Id, "warehouse"> }) {
  return id === "mascot" ? <Mascot /> : <Dunes />;
}

/* ---------- dunes ---------- */

const SUN = { x: 1040, y: 430, r: 205 };
/** Ridges from far to near: height, swell, wavelength, phase. */
const RIDGES = [
  [560, 26, 520, 0.4],
  [610, 38, 700, 2.1],
  [668, 44, 860, 4.35],
  [765, 52, 780, 0.9],
  [872, 46, 940, 3.2],
].map(([base, swell, length, phase]) => (x: number) => base - swell * Math.sin(x / (length / 6.283) + phase) - swell * 0.42 * Math.sin(x / (length / 14.7) + phase * 2.3));

const line = (f: (x: number) => number, from = 0, to = 1600) => {
  let d = "";
  for (let x = from; x <= to; x += 16) d += `${d ? "L" : "M"}${x} ${f(x).toFixed(1)}`;
  return d;
};
const CRESTS = RIDGES.map((f) => line(f));

const ROVER_ON = 2;
const ROVER_X = 1048;
const roverY = Number(RIDGES[ROVER_ON](ROVER_X).toFixed(1));
const roverTilt = Number(((Math.atan2(RIDGES[ROVER_ON](ROVER_X + 40) - RIDGES[ROVER_ON](ROVER_X - 40), 80) * 180) / Math.PI).toFixed(1));

/** Stars, scattered by a small fixed-seed generator so that server and
 * browser draw the same sky. */
const STARS = (() => {
  let seed = 7;
  const next = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  return Array.from({ length: 90 }, () => {
    const y = next() ** 1.6 * 430;
    return { x: Math.round(next() * 1600), y: Math.round(y), r: Number((0.6 + next() * 1.3).toFixed(1)), o: Number(((1 - y / 460) * (0.35 + next() * 0.6)).toFixed(2)) };
  });
})();

function Dunes() {
  const u = useId();
  return (
    <svg viewBox="0 0 1600 1000" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <defs>
        <linearGradient id={`${u}sky`} x1="0" y1="0" x2="0" y2="0.72">
          <stop offset="0" stopColor="var(--wp-1)" />
          <stop offset="0.55" stopColor="var(--wp-2)" />
          <stop offset="1" stopColor="var(--wp-3)" />
        </linearGradient>
        <radialGradient id={`${u}glow`} gradientUnits="userSpaceOnUse" cx={SUN.x} cy={SUN.y} r="820">
          <stop offset="0" stopColor="var(--wp-glow)" stopOpacity="0.9" />
          <stop offset="0.35" stopColor="var(--wp-glow)" stopOpacity="0.32" />
          <stop offset="1" stopColor="var(--wp-glow)" stopOpacity="0" />
        </radialGradient>
        <linearGradient id={`${u}sun`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="var(--wp-sun-1)" />
          <stop offset="1" stopColor="var(--wp-sun-2)" />
        </linearGradient>
        <linearGradient id={`${u}shade`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#000" stopOpacity="0" />
          <stop offset="1" stopColor="#000" stopOpacity="0.5" />
        </linearGradient>
        {/* Crests catch the light nearest the sun. */}
        <radialGradient id={`${u}rim`} gradientUnits="userSpaceOnUse" cx={SUN.x} cy="600" r="640">
          <stop offset="0" stopColor="var(--wp-sun-1)" stopOpacity="0.95" />
          <stop offset="1" stopColor="var(--wp-sun-1)" stopOpacity="0" />
        </radialGradient>
        <linearGradient id={`${u}face`} x1="0" y1="0" x2="0.35" y2="1">
          <stop offset="0" stopColor="var(--wp-face-1)" />
          <stop offset="1" stopColor="var(--wp-face-2)" />
        </linearGradient>
      </defs>
      <rect width="1600" height="1000" fill={`url(#${u}sky)`} />
      {STARS.map((s, i) => (
        <circle key={i} cx={s.x} cy={s.y} r={s.r} fill="#fff" opacity={s.o} />
      ))}
      <rect width="1600" height="1000" fill={`url(#${u}glow)`} />
      {[1.34, 1.78, 2.34].map((k, i) => (
        <circle key={k} cx={SUN.x} cy={SUN.y} r={SUN.r * k} fill="var(--wp-sun-1)" fillOpacity={0.09 - i * 0.022} stroke="var(--wp-sun-1)" strokeOpacity={0.24 - i * 0.07} strokeWidth="1.5" />
      ))}
      <circle cx={SUN.x} cy={SUN.y} r={SUN.r} fill={`url(#${u}sun)`} />
      {CRESTS.map((d, i) => (
        <g key={i}>
          {i === ROVER_ON && <Rover face={`url(#${u}face)`} />}
          <path d={`${d}V1000H0Z`} style={{ fill: `color-mix(in oklab, var(--wp-near) ${i * 25}%, var(--wp-far))` }} />
          <path d={`${d}V1000H0Z`} fill={`url(#${u}shade)`} opacity={0.25 + i * 0.14} />
          <path d={d} fill="none" stroke={`url(#${u}rim)`} strokeWidth={2.4 - i * 0.3} opacity={1 - i * 0.17} />
          {i === ROVER_ON && <path d={line((x) => RIDGES[i](x) + 9, 480, 976)} fill="none" stroke="var(--wp-near)" strokeWidth="4" strokeDasharray="9 7" opacity="0.45" />}
        </g>
      ))}
    </svg>
  );
}

/** Drawn standing on 0,0. Its wheels sink a little into the sand. */
function Rover({ face }: { face: string }) {
  return (
    <g transform={`translate(${ROVER_X} ${roverY}) rotate(${roverTilt})`}>
      <path d="M34 -118V-150" stroke="var(--wp-pupil)" strokeWidth="5" strokeLinecap="round" />
      <circle cx="34" cy="-156" r="8" fill="var(--wp-face-1)" />
      {[-46, 0, 46].map((x) => (
        <g key={x}>
          <circle cx={x} cy="-13" r="20" fill="var(--wp-pupil)" />
          <circle cx={x} cy="-13" r="7" fill="var(--wp-face-1)" opacity="0.75" />
        </g>
      ))}
      <rect x="-62" y="-122" width="124" height="98" rx="32" fill={face} />
      <path d="M-34 -119H30" stroke="#fff" strokeOpacity="0.45" strokeWidth="3" strokeLinecap="round" />
      {[-20, 28].map((x) => (
        <g key={x}>
          <ellipse cx={x} cy="-76" rx="18" ry="22" fill="#fff" />
          <circle className="pupil" cx={x} cy="-76" r="10" fill="var(--wp-pupil)" />
        </g>
      ))}
    </g>
  );
}

/* ---------- mascot ---------- */

const CX = 1010, CY = 470;
/** Rings around the rover's face, each a little rounder and fainter. */
const RINGS = Array.from({ length: 11 }, (_, i) => {
  const r = 178 + i * 62 + i * i * 5;
  return { r, corner: Math.min(r * 0.98, 104 + i * 58), turn: -8 + i * 3.4, fade: 1 - i / 11 };
}).reverse();

function Mascot() {
  const u = useId();
  return (
    <svg viewBox="0 0 1600 1000" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <defs>
        <linearGradient id={`${u}base`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="var(--wp-1)" />
          <stop offset="0.5" stopColor="var(--wp-2)" />
          <stop offset="1" stopColor="var(--wp-3)" />
        </linearGradient>
        <radialGradient id={`${u}glow`} gradientUnits="userSpaceOnUse" cx={CX} cy={CY} r="760">
          <stop offset="0" stopColor="var(--wp-glow)" stopOpacity="0.85" />
          <stop offset="0.45" stopColor="var(--wp-glow)" stopOpacity="0.25" />
          <stop offset="1" stopColor="var(--wp-glow)" stopOpacity="0" />
        </radialGradient>
        <linearGradient id={`${u}face`} x1="0" y1="0" x2="0.35" y2="1">
          <stop offset="0" stopColor="var(--wp-face-1)" />
          <stop offset="1" stopColor="var(--wp-face-2)" />
        </linearGradient>
        <linearGradient id={`${u}ring`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#fff" stopOpacity="0.2" />
          <stop offset="0.55" stopColor="#fff" stopOpacity="0.02" />
          <stop offset="1" stopColor="#000" stopOpacity="0.16" />
        </linearGradient>
      </defs>
      <rect width="1600" height="1000" fill={`url(#${u}base)`} />
      <rect width="1600" height="1000" fill={`url(#${u}glow)`} />
      {RINGS.map(({ r, corner, turn, fade }) => (
        <rect
          key={r}
          x={CX - r}
          y={CY - r}
          width={r * 2}
          height={r * 2}
          rx={corner}
          transform={`rotate(${turn} ${CX} ${CY})`}
          fill={`url(#${u}ring)`}
          fillOpacity={0.3 + fade * 0.4}
          stroke="#fff"
          strokeOpacity={0.05 + fade * 0.16}
          strokeWidth="1.5"
        />
      ))}
      <g transform={`rotate(-8 ${CX} ${CY})`}>
        <rect x={CX - 128} y={CY - 122} width="256" height="256" rx="78" fill="#000" opacity="0.22" />
        <rect x={CX - 128} y={CY - 134} width="256" height="256" rx="78" fill={`url(#${u}face)`} />
        {[-52, 52].map((x) => (
          <g key={x}>
            <ellipse cx={CX + x} cy={CY - 14} rx="40" ry="48" fill="#fff" />
            <circle className="pupil" cx={CX + x} cy={CY - 14} r="22" fill="var(--wp-pupil)" />
          </g>
        ))}
      </g>
    </svg>
  );
}
