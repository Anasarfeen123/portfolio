import { createContext, useContext } from "react";
import type { ChangelogEntry } from "@/data/changelog";

export type AppId =
  | "projects" | "browser" | "terminal" | "about" | "experience" | "photos" | "resume"
  | "contact" | "assistant" | "games" | "activity" | "site" | "settings" | "trash" | "error";

/** Build-time facts, read on the server (git) and passed to the desktop. */
export type SiteInfo = { build: string | null; log: ChangelogEntry[] };

export type Os = {
  info: SiteInfo;
  /** Open an app, or focus it if it's already open. `arg` is a project or demo id, a
   * game or a photo index, depending on the app. */
  open: (app: AppId, arg?: string) => void;
  close: (app: AppId) => void;
  startDesktop: () => void;
  reboot: () => void;
  shutdown: () => void;
};

export const OsContext = createContext<Os | null>(null);

export function useOs(): Os {
  const os = useContext(OsContext);
  if (!os) throw new Error("useOs must be used inside <Shell>");
  return os;
}
