"use client";

import { useEffect, useRef, useSyncExternalStore } from "react";
import { getWallpaper, subscribeSettings } from "@/lib/settings";
import { Warehouse } from "./Warehouse";

const CX = 1010, CY = 470;
/** Rings around the rover's face, each a little rounder and fainter. */
const RINGS = Array.from({ length: 11 }, (_, i) => {
  const r = 178 + i * 62 + i * i * 5;
  return { r, corner: Math.min(r * 0.98, 104 + i * 58), turn: -8 + i * 3.4, fade: 1 - i / 11 };
});

/** The desktop background. The still ones are one drawing, my rover's face
 * sending out rings, in colours set by CSS. Its eyes follow the pointer. */
export function Wallpaper() {
  const id = useSyncExternalStore(subscribeSettings, getWallpaper, () => "rover" as const);
  return id === "warehouse" ? <Warehouse /> : <Mascot />;
}

function Mascot() {
  const ref = useRef<SVGSVGElement>(null);

  useEffect(() => {
    const svg = ref.current!;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const pupils = [...svg.querySelectorAll<SVGCircleElement>(".pupil")];
    const onMove = (e: PointerEvent) => {
      const m = svg.getScreenCTM();
      if (!m) return;
      const at = new DOMPoint(e.clientX, e.clientY).matrixTransform(m.inverse());
      for (const p of pupils) {
        const dx = at.x - Number(p.dataset.x), dy = at.y - Number(p.dataset.y);
        const d = Math.hypot(dx, dy) || 1;
        const reach = Math.min(1, d / 160);
        p.style.transform = `translate(${(dx / d) * 14 * reach}px, ${(dy / d) * 18 * reach}px)`;
      }
    };
    window.addEventListener("pointermove", onMove, { passive: true });
    return () => window.removeEventListener("pointermove", onMove);
  }, []);

  return (
    <svg ref={ref} className="wallpaper" viewBox="0 0 1600 1000" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <defs>
        <linearGradient id="wp-base" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="var(--wp-1)" />
          <stop offset="0.5" stopColor="var(--wp-2)" />
          <stop offset="1" stopColor="var(--wp-3)" />
        </linearGradient>
        <radialGradient id="wp-glow" gradientUnits="userSpaceOnUse" cx={CX} cy={CY} r="760">
          <stop offset="0" stopColor="var(--wp-glow)" stopOpacity="0.85" />
          <stop offset="0.45" stopColor="var(--wp-glow)" stopOpacity="0.25" />
          <stop offset="1" stopColor="var(--wp-glow)" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="wp-face" x1="0" y1="0" x2="0.35" y2="1">
          <stop offset="0" stopColor="var(--wp-face-1)" />
          <stop offset="1" stopColor="var(--wp-face-2)" />
        </linearGradient>
        <linearGradient id="wp-ring" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#fff" stopOpacity="0.2" />
          <stop offset="0.55" stopColor="#fff" stopOpacity="0.02" />
          <stop offset="1" stopColor="#000" stopOpacity="0.16" />
        </linearGradient>
      </defs>
      <rect width="1600" height="1000" fill="url(#wp-base)" />
      <rect width="1600" height="1000" fill="url(#wp-glow)" />
      {[...RINGS].reverse().map(({ r, corner, turn, fade }) => (
        <rect
          key={r}
          x={CX - r}
          y={CY - r}
          width={r * 2}
          height={r * 2}
          rx={corner}
          transform={`rotate(${turn} ${CX} ${CY})`}
          fill="url(#wp-ring)"
          fillOpacity={0.3 + fade * 0.4}
          stroke="#fff"
          strokeOpacity={0.05 + fade * 0.16}
          strokeWidth="1.5"
        />
      ))}
      <g transform={`rotate(-8 ${CX} ${CY})`}>
        <rect x={CX - 128} y={CY - 122} width="256" height="256" rx="78" fill="#000" opacity="0.22" />
        <rect x={CX - 128} y={CY - 134} width="256" height="256" rx="78" fill="url(#wp-face)" />
        {[-52, 52].map((x) => (
          <g key={x}>
            <ellipse cx={CX + x} cy={CY - 14} rx="40" ry="48" fill="#fff" />
            <circle className="pupil" data-x={CX + x} data-y={CY - 14} cx={CX + x} cy={CY - 14} r="22" fill="var(--wp-pupil)" />
          </g>
        ))}
      </g>
    </svg>
  );
}
