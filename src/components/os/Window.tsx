"use client";

import { Minus, Square, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { apps } from "./apps";
import { BAR, WORKSPACES, isSmall, workArea } from "./area";
import { useOs, type AppId } from "./context";
import { AppIcon } from "./icons";

export type Rect = { x: number; y: number; w: number; h: number };
/** `back` is the size to return to when a snapped window is pulled free; `to`
 * is how far its dock icon is, for shrinking into it. */
export type Win = { app: AppId; arg?: string; z: number; slot: number; ws: number; rect?: Rect; back?: Rect; max?: boolean; min?: boolean; to?: { x: number; y: number } };

const EDGES = ["n", "e", "s", "w", "ne", "nw", "se", "sw"] as const;
type Zone = "left" | "right" | "top";

const zoneRect = (z: Zone): Rect => {
  const a = workArea();
  return z === "top" ? a : { ...a, x: z === "left" ? a.x : a.x + a.w / 2, w: a.w / 2 };
};

/** A desktop window. Until it is moved or resized its place comes from CSS, so
 * it can be rendered on the server; after that it keeps an explicit rect.
 * Dragged to a side it takes that half, dragged to the top it fills the
 * screen. On small screens CSS makes every window fill the space anyway. */
export function Window({ win, active, title, preview, away, onFocus, onChange, onMove, onMinimise, onClose, children }: {
  win: Win;
  active: boolean;
  title: string;
  /** Where to draw it, shrunk, while the overview is open. */
  preview?: { x: number; y: number; k: number };
  onFocus: () => void;
  onChange: (patch: Partial<Win>) => void;
  /** How many workspaces to the right of the current one it is. */
  away: number;
  /** Send it to another workspace. */
  onMove: (ws: number) => void;
  onMinimise: () => void;
  onClose: () => void;
  children: React.ReactNode;
}) {
  const os = useOs();
  const ref = useRef<HTMLElement>(null);
  const [zone, setZone] = useState<Zone | null>(null);
  const [w, h] = apps[win.app].size;

  // Move focus into a window when it opens, unless something in it took focus.
  useEffect(() => {
    const el = ref.current;
    if (el && !el.contains(document.activeElement)) el.focus({ preventScroll: true });
  }, []);

  /** Follow the pointer until it is let go. */
  const track = (e: React.PointerEvent, move: (m: PointerEvent, dx: number, dy: number) => void, done?: () => void) => {
    const handle = e.currentTarget as HTMLElement;
    const { clientX, clientY, pointerId } = e;
    handle.setPointerCapture(pointerId);
    const onMove = (m: PointerEvent) => move(m, m.clientX - clientX, m.clientY - clientY);
    const stop = () => {
      handle.removeEventListener("pointermove", onMove);
      handle.removeEventListener("pointerup", stop);
      handle.removeEventListener("pointercancel", stop);
      done?.();
    };
    handle.addEventListener("pointermove", onMove);
    handle.addEventListener("pointerup", stop);
    handle.addEventListener("pointercancel", stop);
  };

  const bounds = (): Rect => {
    const b = ref.current!.getBoundingClientRect();
    return { x: b.left, y: b.top, w: b.width, h: b.height };
  };
  const drag = (e: React.PointerEvent) => {
    if (e.button !== 0 || isSmall() || (e.target as HTMLElement).closest("button")) return;
    const from = bounds();
    const free = win.max ? win.rect ?? { ...from, w: Math.min(w, from.w - 150), h: Math.min(h, from.h - 52) } : win.back;
    // Pulled free, the window keeps the same point under the pointer.
    const start = free ? { x: e.clientX - (free.w * (e.clientX - from.x)) / from.w, y: from.y, w: free.w, h: free.h } : from;
    let moving = false;
    let target: Zone | null = null;
    track(
      e,
      (m, dx, dy) => {
        if (!moving && Math.hypot(dx, dy) < 4) return;
        moving = true;
        target = m.clientX <= Math.max(6, workArea().x - 20) ? "left" : m.clientX >= window.innerWidth - 6 ? "right" : m.clientY <= BAR - 8 ? "top" : null;
        setZone(target);
        onChange({
          max: false,
          back: undefined,
          rect: {
            ...start,
            // Always leave enough of the title bar on screen to grab again.
            x: Math.max(120 - start.w, Math.min(window.innerWidth - 120, start.x + dx)),
            y: Math.max(BAR, Math.min(window.innerHeight - 44, start.y + dy)),
          },
        });
      },
      () => {
        setZone(null);
        if (target === "top") onChange({ max: true, rect: start });
        else if (target) onChange({ rect: zoneRect(target), back: start });
      },
    );
  };

  const resize = (e: React.PointerEvent, edge: string) => {
    if (e.button !== 0) return;
    const s = bounds();
    track(e, (_, dx, dy) => {
      const r = { ...s };
      if (edge.includes("e")) r.w = Math.max(340, s.w + dx);
      if (edge.includes("s")) r.h = Math.max(220, s.h + dy);
      if (edge.includes("w")) {
        r.w = Math.max(340, s.w - dx);
        r.x = s.x + s.w - r.w;
      }
      if (edge.includes("n")) {
        r.y = Math.max(BAR, Math.min(s.y + s.h - 220, s.y + dy));
        r.h = s.y + s.h - r.y;
      }
      onChange({ rect: r, back: undefined });
    });
  };

  const style: React.CSSProperties = win.rect
    ? { left: `min(${win.rect.x}px, 100vw - 120px)`, top: `min(${win.rect.y}px, 100dvh - 44px)`, width: win.rect.w, height: win.rect.h, zIndex: win.z }
    : ({ "--w": `${w}px`, "--h": `${h}px`, "--slot": win.slot, zIndex: win.z } as React.CSSProperties);
  if (preview) style.transform = `translate(${preview.x}px, ${preview.y}px) scale(${preview.k})`;
  else if (win.min && win.to) style.transform = `translate(${win.to.x}px, ${win.to.y}px) scale(0.06)`;
  else if (away) style.transform = `translateX(${away * 100}vw)`;
  const snap = (z: Zone) => onChange({ max: false, rect: zoneRect(z), back: win.back ?? bounds() });
  const ghost = zone && zoneRect(zone);

  return (
    <>
      {ghost && <div className="snap" style={{ left: ghost.x, top: ghost.y, width: ghost.w, height: ghost.h }} />}
      <section
        ref={ref}
        className="win"
        style={style}
        role="dialog"
        aria-label={title}
        tabIndex={-1}
        data-away={(!!away && !preview) || undefined}
        data-min={win.min || undefined}
        data-app={win.app}
        data-active={active || undefined}
        data-max={win.max || undefined}
        data-snapped={!!win.back || undefined}
        data-preview={!!preview || undefined}
        onPointerDownCapture={preview ? undefined : onFocus}
        onFocusCapture={active || preview ? undefined : onFocus}
      >
        <header
          className="win__bar"
          onContextMenu={(e) =>
            os.menu(e, [
              { label: "Minimise", run: onMinimise },
              { label: win.max ? "Restore" : "Maximise", keys: "Alt M", run: () => onChange({ max: !win.max }) },
              null,
              { label: "Left half", run: () => snap("left") },
              { label: "Right half", run: () => snap("right") },
              null,
              { label: "Move to workspace on the left", run: () => onMove(win.ws - 1), off: win.ws === 0 },
              { label: "Move to workspace on the right", run: () => onMove(win.ws + 1), off: win.ws === WORKSPACES - 1 },
              null,
              { label: "Close", keys: "Alt Q", run: onClose },
            ])
          }
          onPointerDown={drag} onDoubleClick={(e) => !(e.target as HTMLElement).closest("button") && onChange({ max: !win.max })}>
          <h2>{title}</h2>
          <div>
            <button type="button" aria-label={`Minimise ${title}`} onClick={onMinimise}>
              <Minus size={14} />
            </button>
            <button type="button" className="win__max" aria-label={`${win.max ? "Restore" : "Maximise"} ${title}`} onClick={() => onChange({ max: !win.max })}>
              <Square size={10} strokeWidth={2.4} />
            </button>
            <button type="button" aria-label={`Close ${title}`} onClick={onClose}>
              <X size={14} />
            </button>
          </div>
        </header>
        <div className="win__body">{children}</div>
        {preview && (
          <button type="button" className="win__pick" style={{ fontSize: 15 / preview.k }} aria-label={`Show ${title}`} onClick={onFocus}>
            <span>
              <AppIcon id={win.app} size={Math.round(40 / preview.k)} />
              {title}
            </span>
          </button>
        )}
        {!win.max && !preview && EDGES.map((d) => <span key={d} className="win__edge" data-edge={d} aria-hidden="true" onPointerDown={(e) => resize(e, d)} />)}
      </section>
    </>
  );
}
