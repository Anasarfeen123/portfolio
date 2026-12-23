"use client";

import { useEffect, useRef } from "react";
import { WALLPAPERS, getWallpaper, saveSettings } from "@/lib/settings";
import { useOs } from "./context";

/** The menu you get by right-clicking the desktop. */
export function DeskMenu({ at, busy, onClose, onSearch, onTile, onShowDesktop }: {
  at: { x: number; y: number };
  /** Whether any window is showing. */
  busy: boolean;
  onClose: () => void;
  onSearch: () => void;
  onTile: () => void;
  onShowDesktop: () => void;
}) {
  const os = useOs();
  const ref = useRef<HTMLDivElement>(null);

  // Keep the menu on screen, and give it the keyboard.
  useEffect(() => {
    const el = ref.current!;
    const b = el.getBoundingClientRect();
    el.style.left = `${Math.max(4, Math.min(at.x, window.innerWidth - b.width - 6))}px`;
    el.style.top = `${Math.max(4, Math.min(at.y, window.innerHeight - b.height - 6))}px`;
    el.querySelector<HTMLElement>("button:enabled")?.focus({ preventScroll: true });
    const outside = (e: PointerEvent) => !el.contains(e.target as Node) && onClose();
    window.addEventListener("pointerdown", outside, true);
    window.addEventListener("blur", onClose);
    return () => {
      window.removeEventListener("pointerdown", outside, true);
      window.removeEventListener("blur", onClose);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [at]);

  const nextWallpaper = () => saveSettings({ wallpaper: WALLPAPERS[(WALLPAPERS.findIndex((w) => w.id === getWallpaper()) + 1) % WALLPAPERS.length].id });
  const items: ([string, () => void, string?, boolean?] | null)[] = [
    ["Search", onSearch, "Ctrl K"],
    ["Open in Terminal", () => os.open("terminal")],
    null,
    ["Tile windows", onTile, "Alt T", !busy],
    ["Show the desktop", onShowDesktop, "Alt D", !busy],
    null,
    ["Next background", nextWallpaper],
    ["Settings", () => os.open("settings")],
  ];

  return (
    <div
      ref={ref}
      className="deskmenu"
      role="menu"
      style={{ left: at.x, top: at.y }}
      onContextMenu={(e) => e.preventDefault()}
      onKeyDown={(e) => {
        if (e.key === "Escape" || e.key === "Tab") return onClose();
        if (e.key !== "ArrowDown" && e.key !== "ArrowUp") return;
        e.preventDefault();
        const all = [...ref.current!.querySelectorAll<HTMLElement>("button:enabled")];
        all[(all.indexOf(document.activeElement as HTMLElement) + (e.key === "ArrowDown" ? 1 : -1) + all.length) % all.length].focus();
      }}
    >
      {items.map((item, i) =>
        item ? (
          <button
            key={item[0]}
            type="button"
            role="menuitem"
            disabled={item[3]}
            onClick={() => {
              onClose();
              item[1]();
            }}
          >
            {item[0]}
            {item[2] && <span>{item[2]}</span>}
          </button>
        ) : (
          <hr key={i} />
        ),
      )}
    </div>
  );
}
