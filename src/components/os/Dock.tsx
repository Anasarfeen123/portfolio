"use client";

import { apps } from "./apps";
import { useOs, type AppId } from "./context";
import { AppIcon } from "./icons";
import type { Win } from "./Window";

const PINNED: AppId[] = ["projects", "browser", "about", "experience", "resume", "contact", "terminal", "games", "photos", "trash"];

/** The dock: favourites, whatever else is running, and the app grid. */
export function Dock({ wins, activeApp, appsOpen, onPick, onApps }: { wins: Win[]; activeApp?: AppId; appsOpen: boolean; onPick: (app: AppId) => void; onApps: () => void }) {
  const os = useOs();
  const extra = wins.map((w) => w.app).filter((id) => !PINNED.includes(id) && id !== "error");
  const item = (id: AppId) => (
    <li key={id}>
      <button
        type="button"
        data-dock={id}
        onContextMenu={(e) =>
          os.menu(e, [
            { label: wins.some((w) => w.app === id) ? "Show" : "Open", run: () => os.open(id) },
            null,
            { label: "Quit", run: () => os.close(id), off: !wins.some((w) => w.app === id) },
          ])
        }
        aria-label={apps[id].title} data-running={wins.some((w) => w.app === id) || undefined} data-active={id === activeApp || undefined} onClick={() => onPick(id)}>
        <AppIcon id={id} size={48} />
      </button>
      <span className="dock__tip" aria-hidden="true">{apps[id].title}</span>
    </li>
  );
  return (
    <nav className="dock" aria-label="Dock" style={{ "--n": Math.max(12, PINNED.length + extra.length + 1) } as React.CSSProperties}>
      <ul>
        {PINNED.map(item)}
        {extra.length > 0 && <li className="dock__rule" aria-hidden="true" />}
        {extra.map(item)}
      </ul>
      <div>
        <button type="button" className="dock__apps" aria-label="Show apps" aria-pressed={appsOpen} onClick={onApps}>
          <svg width="26" height="26" viewBox="0 0 26 26" fill="currentColor" aria-hidden="true">
            {[4, 13, 22].flatMap((y) => [4, 13, 22].map((x) => <circle key={`${x} ${y}`} cx={x} cy={y} r="2.7" />))}
          </svg>
        </button>
        <span className="dock__tip" aria-hidden="true">Show apps</span>
      </div>
    </nav>
  );
}
