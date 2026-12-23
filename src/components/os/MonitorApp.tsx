"use client";

import { useContext, useEffect, useState } from "react";
import { RunningContext, useOs, type AppId } from "./context";
import { AppIcon } from "./icons";

const SPAN = 60;
type Sample = { fps: number[]; total: number; per: Record<string, number>; heap?: number };

/** What this page is really doing: frames drawn per second, elements on the
 * page, memory where the browser tells, and one process per open window. */
export function MonitorApp() {
  const os = useOs();
  const wins = useContext(RunningContext);
  const [picked, setPicked] = useState<AppId | "desktop" | null>(null);
  const [s, setS] = useState<Sample>({ fps: [], total: 0, per: {} });

  useEffect(() => {
    let frames = 0;
    let last = performance.now();
    let raf = requestAnimationFrame(function count() {
      frames++;
      raf = requestAnimationFrame(count);
    });
    const id = window.setInterval(() => {
      const now = performance.now();
      const fps = Math.round((frames * 1000) / (now - last));
      frames = 0;
      last = now;
      const per: Record<string, number> = {};
      document.querySelectorAll<HTMLElement>(".win").forEach((w) => (per[w.dataset.app!] = w.querySelectorAll("*").length));
      const memory = (performance as { memory?: { usedJSHeapSize: number } }).memory;
      setS((old) => ({ fps: [...old.fps, fps].slice(-SPAN), total: document.querySelectorAll("*").length, per, heap: memory?.usedJSHeapSize }));
    }, 1000);
    return () => {
      cancelAnimationFrame(raf);
      window.clearInterval(id);
    };
  }, []);

  const peak = Math.max(60, ...s.fps);
  const points = s.fps.map((f, i) => `${((SPAN - s.fps.length + i) / (SPAN - 1)) * 600},${118 - (f / peak) * 108}`);
  const front = Math.max(...wins.filter((w) => !w.min).map((w) => w.z));
  const own = s.total - Object.values(s.per).reduce((a, b) => a + b, 0);
  const rows: { id: AppId | "desktop"; title: string; state: string; size?: number }[] = [
    { id: "desktop", title: "Desktop", state: "Running", size: s.total ? own : undefined },
    ...wins.map((w) => ({ id: w.app, title: w.title, state: w.min ? "Minimised" : w.z === front ? "In front" : "Open", size: s.per[w.app] })),
  ];
  const target = rows.find((r) => r.id === picked);

  return (
    <div className="mon">
      <dl>
        <div>
          <dt>Frames per second</dt>
          <dd>{s.fps.at(-1) ?? "…"}</dd>
        </div>
        <div>
          <dt>Elements on the page</dt>
          <dd>{s.total ? s.total.toLocaleString("en") : "…"}</dd>
        </div>
        {s.heap !== undefined && (
          <div>
            <dt>Memory</dt>
            <dd>{Math.round(s.heap / 1_048_576)} MB</dd>
          </div>
        )}
      </dl>
      <svg viewBox="0 0 600 120" preserveAspectRatio="none" role="img" aria-label="Frames per second over the last minute">
        {[10, 46, 82, 118].map((y) => (
          <line key={y} x1="0" x2="600" y1={y} y2={y} />
        ))}
        {points.length > 1 && (
          <>
            <polygon points={`${points[0].split(",")[0]},120 ${points.join(" ")} 600,120`} />
            <polyline points={points.join(" ")} />
          </>
        )}
      </svg>
      <div className="mon__table" role="group" aria-label="Processes">
        <div aria-hidden="true">
          <span>Process</span>
          <span>State</span>
          <span>Elements</span>
        </div>
        {rows.map((r) => (
          <button key={r.id} type="button" aria-pressed={picked === r.id} onClick={() => setPicked(r.id)}>
            <span>
              <AppIcon id={r.id === "desktop" ? "site" : r.id} size={22} /> {r.title}
            </span>
            <span>{r.state}</span>
            <span>{r.size?.toLocaleString("en") ?? "…"}</span>
          </button>
        ))}
      </div>
      <div className="mon__foot">
        <span>{target?.id === "desktop" && "Ending the desktop restarts the machine."}</span>
        <button type="button" className="btn btn--solid" disabled={!target} onClick={() => target && (target.id === "desktop" ? os.reboot() : os.close(target.id))}>
          End process
        </button>
      </div>
    </div>
  );
}
