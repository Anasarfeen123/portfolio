import { createContext, useContext } from "react";
import type { ChangelogEntry } from "@/data/changelog";

export type AppId =
  | "projects" | "browser" | "terminal" | "about" | "experience" | "photos" | "resume"
  | "contact" | "assistant" | "games" | "activity" | "site" | "settings" | "trash" | "monitor" | "editor" | "calculator" | "error";

/** Build-time facts, read on the server (git) and passed to the desktop. */
export type SiteInfo = { build: string | null; log: ChangelogEntry[] };

export type Notice = { id: number; app: AppId; title: string; body: string; time: string; opens?: AppId };
export type MenuItem = { label: string; run: () => void; keys?: string; off?: boolean } | null;
/** A right-click menu; `null` items are dividers. */
export type MenuAt = { x: number; y: number; items: MenuItem[] };

export type Os = {
  info: SiteInfo;
  /** Open an app, or focus it if it's already open. `arg` is a project or demo id, a
   * game or a photo index, depending on the app. */
  open: (app: AppId, arg?: string) => void;
  close: (app: AppId) => void;
  /** Show a right-click menu at the pointer. */
  menu: (e: React.MouseEvent, items: MenuItem[]) => void;
  /** Show a notification from an app. Clicking it opens `opens`, or the app. */
  notify: (app: AppId, title: string, body: string, opens?: AppId) => void;
  lock: () => void;
  startDesktop: () => void;
  reboot: () => void;
  shutdown: () => void;
};

/** Every open window, for the System Monitor. */
export const RunningContext = createContext<{ app: AppId; title: string; z: number; ws: number; min?: boolean }[]>([]);

export const OsContext = createContext<Os | null>(null);

export function useOs(): Os {
  const os = useContext(OsContext);
  if (!os) throw new Error("useOs must be used inside <Shell>");
  return os;
}
