"use client";

import { useEffect, useRef } from "react";
import type { MenuAt } from "./context";

/** The right-click menu, for the desktop, the dock, title bars and files. */
export function Menu({ menu, onClose }: { menu: MenuAt; onClose: () => void }) {
  const ref = useRef<HTMLDivElement>(null);

  // Keep the menu on screen, and give it the keyboard.
  useEffect(() => {
    const el = ref.current!;
    const b = el.getBoundingClientRect();
    el.style.left = `${Math.max(4, Math.min(menu.x, window.innerWidth - b.width - 6))}px`;
    el.style.top = `${Math.max(4, Math.min(menu.y, window.innerHeight - b.height - 6))}px`;
    el.querySelector<HTMLElement>("button:enabled")?.focus({ preventScroll: true });
    const outside = (e: PointerEvent) => !el.contains(e.target as Node) && onClose();
    window.addEventListener("pointerdown", outside, true);
    window.addEventListener("blur", onClose);
    return () => {
      window.removeEventListener("pointerdown", outside, true);
      window.removeEventListener("blur", onClose);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [menu]);

  return (
    <div
      ref={ref}
      className="deskmenu"
      role="menu"
      style={{ left: menu.x, top: menu.y }}
      onContextMenu={(e) => e.preventDefault()}
      onKeyDown={(e) => {
        if (e.key === "Escape" || e.key === "Tab") return onClose();
        if (e.key !== "ArrowDown" && e.key !== "ArrowUp") return;
        e.preventDefault();
        const all = [...ref.current!.querySelectorAll<HTMLElement>("button:enabled")];
        all[(all.indexOf(document.activeElement as HTMLElement) + (e.key === "ArrowDown" ? 1 : -1) + all.length) % all.length].focus();
      }}
    >
      {menu.items.map((item, i) =>
        item ? (
          <button
            key={item.label}
            type="button"
            role="menuitem"
            disabled={item.off}
            onClick={() => {
              onClose();
              item.run();
            }}
          >
            {item.label}
            {item.keys && <span>{item.keys}</span>}
          </button>
        ) : (
          <hr key={i} />
        ),
      )}
    </div>
  );
}
