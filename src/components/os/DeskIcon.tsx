"use client";

import { useRef, useState } from "react";
import { apps } from "./apps";
import { isSmall, workArea } from "./area";
import { useOs, type AppId } from "./context";
import { AppIcon } from "./icons";

/** An icon on the desktop. Click to open it, or drag it somewhere else. */
export function DeskIcon({ id, picked }: { id: AppId; picked: boolean }) {
  const { open } = useOs();
  const [at, setAt] = useState({ x: 0, y: 0 });
  const [held, setHeld] = useState(false);
  const dragged = useRef(false);

  const grab = (e: React.PointerEvent<HTMLButtonElement>) => {
    dragged.current = false;
    if (e.button !== 0 || e.pointerType !== "mouse" || isSmall()) return;
    const el = e.currentTarget;
    const { clientX, clientY, pointerId } = e;
    const r = el.getBoundingClientRect();
    const area = workArea();
    el.setPointerCapture(pointerId);
    const move = (m: PointerEvent) => {
      const dx = m.clientX - clientX, dy = m.clientY - clientY;
      if (!dragged.current && Math.hypot(dx, dy) < 5) return;
      dragged.current = true;
      setHeld(true);
      setAt({
        x: at.x + Math.max(area.x - r.left, Math.min(area.x + area.w - r.right, dx)),
        y: at.y + Math.max(area.y - r.top, Math.min(area.y + area.h - r.bottom, dy)),
      });
    };
    const stop = () => {
      el.removeEventListener("pointermove", move);
      el.removeEventListener("pointerup", stop);
      el.removeEventListener("pointercancel", stop);
      setHeld(false);
    };
    el.addEventListener("pointermove", move);
    el.addEventListener("pointerup", stop);
    el.addEventListener("pointercancel", stop);
  };

  return (
    <button
      type="button"
      data-icon={id}
      data-picked={picked || undefined}
      data-held={held || undefined}
      style={at.x || at.y ? { transform: `translate(${at.x}px, ${at.y}px)` } : undefined}
      onPointerDown={grab}
      onClick={() => {
        if (!dragged.current) open(id);
        dragged.current = false;
      }}
    >
      <AppIcon id={id} size={64} />
      <span>{apps[id].title}</span>
    </button>
  );
}
