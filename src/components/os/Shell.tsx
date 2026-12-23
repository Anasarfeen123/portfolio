"use client";

import { useCallback, useEffect, useMemo, useState, useSyncExternalStore } from "react";
import { findDemo } from "@/data/demos";
import { profile, projects } from "@/data/portfolio";
import { getPhase, setPhase, subscribePhase, type Phase } from "@/lib/boot";
import { appIds, apps } from "./apps";
import { DeskMenu } from "./DeskMenu";
import { OsContext, type AppId, type Os, type SiteInfo } from "./context";
import { Log, bootLines, shutdownLines } from "./Log";
import { workArea } from "./area";
import { Dock } from "./Dock";
import { AppIcon } from "./icons";
import { Overview } from "./Overview";
import { Panel, type Popup } from "./Panel";
import { Terminal } from "./Terminal";
import { Wallpaper } from "./Wallpaper";
import { Window, type Win } from "./Window";

/** Windows as a list. The highest z that isn't minimised is the active one. */
function openWin(wins: Win[], app: AppId, arg?: string): Win[] {
  const z = Math.max(0, ...wins.map((w) => w.z)) + 1;
  const existing = wins.find((w) => w.app === app);
  if (existing) return wins.map((w) => (w === existing ? { ...w, z, min: false, arg: arg ?? w.arg } : w));
  let slot = 0;
  while (wins.some((w) => w.slot === slot)) slot++;
  return [...wins, { app, arg, z, slot }];
}

const topOf = (wins: Win[]) => wins.filter((w) => !w.min).sort((a, b) => b.z - a.z)[0] as Win | undefined;

function titleOf(w: Win) {
  const project = w.app === "projects" && projects.find((p) => p.id === w.arg);
  const demo = w.app === "browser" && findDemo(w.arg);
  if (demo) return `${demo.title} - Browser`;
  return project ? project.title.split(" – ")[0] : apps[w.app].title;
}

function pathOf(w: Win | undefined) {
  if (!w) return "/";
  if (w.app === "projects" && w.arg) return `/work/${w.arg}`;
  if (w.app === "browser" && findDemo(w.arg)) return `/demos/${w.arg}`;
  return apps[w.app].path ?? "/";
}

/** Share the screen between every window that isn't minimised. */
function tile(wins: Win[]): Win[] {
  const shown = wins.filter((w) => !w.min);
  const cols = Math.ceil(Math.sqrt(shown.length));
  const rows = Math.ceil(shown.length / cols);
  const gap = 8;
  const area = workArea();
  const W = area.w - gap, H = area.h - gap;
  return wins.map((win) => {
    const i = shown.indexOf(win);
    if (i < 0) return win;
    const row = Math.floor(i / cols);
    const inRow = row === rows - 1 ? shown.length - row * cols : cols;
    const w = W / inRow, h = H / rows;
    return { ...win, max: false, back: undefined, rect: { x: area.x + gap + (i % cols) * w, y: area.y + gap + row * h, w: w - gap, h: h - gap } };
  });
}

type Preview = { x: number; y: number; k: number };

/** Where each open window goes, and how small, when the overview shows them
 * side by side. Measured from the page, as untouched windows sit where CSS
 * puts them. */
function layOut(wins: Win[]): Partial<Record<AppId, Preview>> {
  const shown = wins.filter((w) => !w.min).sort((a, b) => a.slot - b.slot);
  const area = workArea();
  const top = area.y + 92, H = window.innerHeight - top - 56;
  const cols = Math.ceil(Math.sqrt(shown.length * (area.w > H ? 1 : 0.4)));
  const rows = Math.ceil(shown.length / cols);
  const cw = area.w / cols, ch = H / rows;
  const out: Partial<Record<AppId, Preview>> = {};
  shown.forEach((w, i) => {
    const r = document.querySelector(`.win[data-app="${w.app}"]`)?.getBoundingClientRect();
    if (!r?.width) return;
    const row = Math.floor(i / cols);
    const inRow = row === rows - 1 ? shown.length - row * cols : cols;
    const k = Math.min(0.85, (cw - 48) / r.width, (ch - 56) / r.height);
    const cx = area.x + (area.w - inRow * cw) / 2 + ((i % cols) + 0.5) * cw;
    const cy = top + (row + 0.5) * ch - 10;
    out[w.app] = { x: cx - (r.width * k) / 2 - r.left, y: cy - (r.height * k) / 2 - r.top, k };
  });
  return out;
}

/** Shortcuts on the desktop itself; phones show every app there instead. */
const SHORTCUTS: AppId[] = ["projects", "browser", "resume", "about"];

/**
 * The whole site: boot log, text console, desktop, shutdown log. Which one is
 * showing lives on <html data-phase> (lib/boot.ts). The desktop is always
 * rendered, so pages arrive as real HTML with their window already open.
 */
export function Shell({ info, initial }: { info: SiteInfo; initial?: { app: AppId; arg?: string } }) {
  const phase = useSyncExternalStore<Phase | "server">(subscribePhase, getPhase, () => "server");
  const [wins, setWins] = useState<Win[]>(() => (initial ? openWin([], initial.app, initial.arg) : []));
  const [popup, setPopup] = useState<Popup>(null);
  const [menuAt, setMenuAt] = useState<{ x: number; y: number } | null>(null);
  const [overview, setOverview] = useState<{ apps: boolean; at: Partial<Record<AppId, Preview>> } | null>(null);
  const [searching, setSearching] = useState(false);
  const top = topOf(wins);
  const path = pathOf(top);
  const keepUrl = top?.app === "error";

  useEffect(() => {
    document.documentElement.setAttribute("data-ready", "");
  }, []);

  // Keep the address shareable: it always names the window in front.
  useEffect(() => {
    if (!keepUrl && window.location.pathname !== path) window.history.replaceState(null, "", path);
  }, [path, keepUrl]);

  const os = useMemo<Os>(
    () => ({
      info,
      open: (app, arg) => setWins((w) => openWin(w, app, arg)),
      close: (app) => setWins((w) => w.filter((x) => x.app !== app)),
      startDesktop: () => {
        setPhase("desktop");
        // The first thing a visitor sees should say whose desktop this is.
        if (!window.matchMedia("(max-width: 720px)").matches) setWins((w) => (w.length ? w : openWin(w, "about")));
      },
      reboot: () => {
        setWins([]);
        setPhase("boot");
      },
      shutdown: () => {
        setWins([]);
        setPhase("off");
      },
    }),
    [info],
  );

  const patch = (app: AppId, p: Partial<Win>) => setWins((w) => w.map((x) => (x.app === app ? { ...x, ...p } : x)));
  const closeOverview = useCallback(() => {
    setOverview(null);
    setSearching(false);
  }, []);
  /** With nothing open there is nothing to lay out, so show the apps. */
  const openOverview = useCallback(
    (appsToo: boolean) => {
      setPopup(null);
      setSearching(false);
      setOverview({ apps: appsToo || !wins.some((w) => !w.min), at: layOut(wins) });
    },
    [wins],
  );
  useEffect(() => {
    if (!overview) return;
    const esc = (e: KeyboardEvent) => e.key === "Escape" && closeOverview();
    window.addEventListener("keydown", esc);
    window.addEventListener("resize", closeOverview);
    return () => {
      window.removeEventListener("keydown", esc);
      window.removeEventListener("resize", closeOverview);
    };
  }, [overview, closeOverview]);

  const tileAll = useCallback(() => setWins((w) => (w.some((x) => !x.min) ? tile(w) : w)), []);
  const showDesktop = useCallback(() => setWins((w) => w.map((x) => ({ ...x, min: true }))), []);

  // Keys that belong to the desktop rather than to a window. `code`, not
  // `key`: with Alt held, many keyboard layouts produce another character.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (getPhase() !== "desktop") return;
      const act = (fn: () => void) => {
        e.preventDefault();
        fn();
      };
      if ((e.ctrlKey || e.metaKey) && !e.altKey && !e.shiftKey && e.code === "KeyK") return act(() => (overview ? closeOverview() : openOverview(false)));
      if (!e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return;
      if (e.code === "KeyT") return act(tileAll);
      if (e.code === "KeyD") return act(showDesktop);
      if (e.code === "Backquote")
        return act(() =>
          setWins((w) => {
            const back = [...w].sort((a, b) => a.z - b.z)[0];
            return back ? openWin(w, back.app) : w;
          }),
        );
      if (e.code === "KeyM") return act(() => setWins((w) => w.map((x) => (x === topOf(w) ? { ...x, max: !x.max } : x))));
      if (e.code === "KeyQ") return act(() => setWins((w) => w.filter((x) => x !== topOf(w))));
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [tileAll, showDesktop, overview, openOverview, closeOverview]);

  const toConsole = useCallback(() => setPhase("tty"), []);
  const powerOn = useCallback(() => setPhase("boot"), []);
  const lines = useMemo(() => bootLines(info.build), [info.build]);

  return (
    <OsContext.Provider value={os}>
      {(phase === "server" || phase === "boot") && <Log lines={lines} action="continue" active={phase === "boot"} onContinue={toConsole} />}
      {phase === "off" && <Log lines={shutdownLines} action="power back on" active onContinue={powerOn} />}
      {phase === "tty" && <Terminal tty />}

      <div
        className="desk"
        data-view={overview ? (overview.apps || searching ? "apps" : "windows") : undefined}
        onContextMenu={(e) => {
          // Inside windows the browser's own menu is more useful.
          if ((e.target as HTMLElement).closest(".win, .panel, .dock, .over")) return;
          e.preventDefault();
          setMenuAt({ x: e.clientX, y: e.clientY });
        }}
      >
        <h1 className="sr-only">
          {profile.name}, {profile.role}
        </h1>
        <Wallpaper />
        <Panel overview={!!overview} popup={popup} setPopup={setPopup} onActivities={() => (overview ? closeOverview() : openOverview(false))} />
        <main>
          <ul className="icons">
            {appIds.map((id) => (
              <li key={id} data-shortcut={SHORTCUTS.includes(id) || undefined}>
                <button type="button" onClick={() => os.open(id)}>
                  <AppIcon id={id} size={64} />
                  <span>{apps[id].title}</span>
                </button>
              </li>
            ))}
          </ul>
          <p className="sign">
            <b>{profile.name}</b>
            {profile.role}
          </p>
          {overview && <Overview showApps={overview.apps} onSearching={setSearching} onClose={closeOverview} />}
          {wins.map((w) => {
            const { View } = apps[w.app];
            return (
              <Window
                key={w.app}
                win={w}
                active={w === top}
                title={titleOf(w)}
                preview={overview?.at[w.app]}
                onFocus={() => {
                  if (overview) closeOverview();
                  if (w !== top) os.open(w.app);
                }}
                onChange={(p) => patch(w.app, p)}
                onClose={() => os.close(w.app)}
              >
                <View arg={w.arg} />
              </Window>
            );
          })}
        </main>
        <Dock
          wins={wins}
          activeApp={overview ? undefined : top?.app}
          appsOpen={!!overview?.apps}
          onApps={() => (overview?.apps ? closeOverview() : openOverview(true))}
          onPick={(app) => {
            const running = !overview && app === top?.app;
            closeOverview();
            if (running) patch(app, { min: true });
            else os.open(app);
          }}
        />
        {menuAt && <DeskMenu at={menuAt} onClose={() => setMenuAt(null)} onSearch={() => openOverview(false)} onTile={tileAll} onShowDesktop={showDesktop} busy={wins.some((w) => !w.min)} />}
      </div>
    </OsContext.Provider>
  );
}
