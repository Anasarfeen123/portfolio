"use client";

import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { findDemo } from "@/data/demos";
import { profile, projects } from "@/data/portfolio";
import { getPhase, setPhase, subscribePhase, type Phase } from "@/lib/boot";
import { appIds, apps } from "./apps";
import { OsContext, RunningContext, type AppId, type MenuAt, type Notice, type Os, type SiteInfo } from "./context";
import { Log, bootLines, shutdownLines } from "./Log";
import { WORKSPACES, isSmall, workArea } from "./area";
import { DeskIcon } from "./DeskIcon";
import { Dock } from "./Dock";
import { AppIcon } from "./icons";
import { LockScreen } from "./LockScreen";
import { Menu } from "./Menu";
import { Toast } from "./Notices";
import { Overview } from "./Overview";
import { Panel, type Popup } from "./Panel";
import { nextWallpaper } from "@/lib/settings";
import { Terminal } from "./Terminal";
import { Wallpaper } from "./Wallpaper";
import { Window, type Win } from "./Window";

/** Windows as a list. The highest z that isn't minimised is the active one. */
function openWin(wins: Win[], ws: number, app: AppId, arg?: string): Win[] {
  const z = Math.max(0, ...wins.map((w) => w.z)) + 1;
  const existing = wins.find((w) => w.app === app);
  if (existing) return wins.map((w) => (w === existing ? { ...w, z, min: false, arg: arg ?? w.arg } : w));
  let slot = 0;
  while (wins.some((w) => w.ws === ws && w.slot === slot)) slot++;
  return [...wins, { app, arg, z, slot, ws }];
}

const showing = (wins: Win[], ws: number) => wins.filter((w) => !w.min && w.ws === ws);
const topOf = (wins: Win[], ws: number) => showing(wins, ws).sort((a, b) => b.z - a.z)[0] as Win | undefined;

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
function tile(wins: Win[], ws: number): Win[] {
  const shown = showing(wins, ws);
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
function layOut(wins: Win[], ws: number): Partial<Record<AppId, Preview>> {
  const shown = showing(wins, ws).sort((a, b) => a.slot - b.slot);
  const area = workArea();
  const top = area.y + (isSmall() ? 92 : 196), H = area.y + area.h - top - 40;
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

/** A window on its way into the dock: how far away its icon is. */
function minimised(w: Win): Win {
  if (w.min) return w;
  const from = document.querySelector(`.win[data-app="${w.app}"]`)?.getBoundingClientRect();
  const icon = document.querySelector(`[data-dock="${w.app}"]`)?.getBoundingClientRect();
  // No dock on phones: drop off the bottom instead.
  const to = icon?.width ? { x: icon.left + 12, y: icon.top + 12 } : { x: window.innerWidth / 2, y: window.innerHeight };
  return { ...w, min: true, to: from && { x: to.x - from.left, y: to.y - from.top } };
}

type Box = { x: number; y: number; w: number; h: number };

/** Shortcuts on the desktop itself; phones show every app there instead. */
const SHORTCUTS: AppId[] = ["projects", "browser", "resume", "about"];

/**
 * The whole site: boot log, text console, desktop, shutdown log. Which one is
 * showing lives on <html data-phase> (lib/boot.ts). The desktop is always
 * rendered, so pages arrive as real HTML with their window already open.
 */
export function Shell({ info, initial }: { info: SiteInfo; initial?: { app: AppId; arg?: string } }) {
  const phase = useSyncExternalStore<Phase | "server">(subscribePhase, getPhase, () => "server");
  const [{ wins, ws }, setDesk] = useState<{ wins: Win[]; ws: number }>(() => ({ wins: initial ? openWin([], 0, initial.app, initial.arg) : [], ws: 0 }));
  const setWins = useCallback((change: (wins: Win[], ws: number) => Win[]) => setDesk((d) => ({ ...d, wins: change(d.wins, d.ws) })), []);
  const goTo = useCallback((to: number) => setDesk((d) => ({ ...d, ws: Math.max(0, Math.min(WORKSPACES - 1, to)) })), []);
  const [popup, setPopup] = useState<Popup>(null);
  const [menuAt, setMenuAt] = useState<MenuAt | null>(null);
  const [notices, setNotices] = useState<Notice[]>([]);
  const [toast, setToast] = useState<Notice | null>(null);
  const [locked, setLocked] = useState(false);
  const [band, setBand] = useState<Box | null>(null);
  const [picked, setPicked] = useState<string[]>([]);
  const [switcher, setSwitcher] = useState<{ list: AppId[]; at: number } | null>(null);
  const noticeId = useRef(0);
  const [overview, setOverview] = useState<{ apps: boolean; at: Partial<Record<AppId, Preview>> } | null>(null);
  const [searching, setSearching] = useState(false);
  const top = topOf(wins, ws);
  const path = pathOf(top);
  const keepUrl = top?.app === "error";

  useEffect(() => {
    document.documentElement.setAttribute("data-ready", "");
  }, []);

  // Keep the address shareable: it always names the window in front.
  useEffect(() => {
    if (!keepUrl && window.location.pathname !== path) window.history.replaceState(null, "", path);
  }, [path, keepUrl]);

  const notify = useCallback<Os["notify"]>((app, title, body, opens) => {
    const time = new Date().toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" });
    const n = { id: ++noticeId.current, app, title, body, time, opens };
    setNotices((list) => [n, ...list].slice(0, 5));
    setToast(n);
  }, []);
  /** One notification, or all of them. */
  const dismiss = useCallback((id?: number) => {
    setNotices((list) => (id === undefined ? [] : list.filter((n) => n.id !== id)));
    setToast(null);
  }, []);
  const hideToast = useCallback(() => setToast(null), []);
  const unlock = useCallback(() => setLocked(false), []);

  const os = useMemo<Os>(
    () => ({
      info,
      // An app that is already open is shown on the workspace it is on.
      open: (app, arg) => setDesk((d) => ({ wins: openWin(d.wins, d.ws, app, arg), ws: d.wins.find((w) => w.app === app)?.ws ?? d.ws })),
      close: (app) => setWins((w) => w.filter((x) => x.app !== app)),
      menu: (e, items) => {
        e.preventDefault();
        e.stopPropagation();
        setMenuAt({ x: e.clientX, y: e.clientY, items });
      },
      notify,
      lock: () => {
        setPopup(null);
        setLocked(true);
      },
      startDesktop: () => {
        setPhase("desktop");
        window.setTimeout(() => notify("site", "Welcome to my desktop", "Everything opens. Start with my projects: the ones with a green badge run right here.", "projects"), 1500);
        // The first thing a visitor sees should say whose desktop this is.
        if (!window.matchMedia("(max-width: 720px)").matches) setWins((w, at) => (w.length ? w : openWin(w, at, "about")));
      },
      reboot: () => {
        setDesk({ wins: [], ws: 0 });
        setPhase("boot");
      },
      shutdown: () => {
        setDesk({ wins: [], ws: 0 });
        setPhase("off");
      },
    }),
    [info, notify, setWins],
  );

  const minimise = (app: AppId) => setWins((w) => w.map((x) => (x.app === app ? minimised(x) : x)));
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
      setOverview({ apps: appsToo || !wins.some((w) => !w.min), at: layOut(wins, ws) });
    },
    [wins, ws],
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

  const tileAll = useCallback(() => setWins((w, at) => (showing(w, at).length ? tile(w, at) : w)), [setWins]);
  const showDesktop = useCallback(() => setWins((w, at) => w.map((x) => (x.ws === at ? minimised(x) : x))), [setWins]);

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
      if (e.ctrlKey && e.altKey && (e.code === "ArrowLeft" || e.code === "ArrowRight"))
        return act(() => {
          closeOverview();
          goTo(ws + (e.code === "ArrowLeft" ? -1 : 1));
        });
      if (!e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return;
      if (e.code === "KeyL") return act(os.lock);
      if (e.code === "KeyT") return act(tileAll);
      if (e.code === "KeyD") return act(showDesktop);
      if (e.code === "Backquote")
        return act(() => {
          const list = switcher?.list ?? [...wins].sort((a, b) => b.z - a.z).map((w) => w.app);
          if (list.length) setSwitcher({ list, at: ((switcher?.at ?? 0) + 1) % list.length });
        });
      if (e.code === "KeyM") return act(() => setWins((w, at) => w.map((x) => (x === topOf(w, at) ? { ...x, max: !x.max } : x))));
      if (e.code === "KeyQ") return act(() => setWins((w, at) => w.filter((x) => x !== topOf(w, at))));
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [tileAll, showDesktop, overview, openOverview, closeOverview, os, switcher, wins, ws, goTo, setWins]);

  // Letting go of Alt goes to the window picked in the switcher.
  useEffect(() => {
    if (!switcher) return;
    const cancel = () => setSwitcher(null);
    const up = (e: KeyboardEvent) => {
      if (e.key !== "Alt") return;
      e.preventDefault();
      cancel();
      os.open(switcher.list[switcher.at]);
    };
    window.addEventListener("keyup", up);
    window.addEventListener("blur", cancel);
    return () => {
      window.removeEventListener("keyup", up);
      window.removeEventListener("blur", cancel);
    };
  }, [switcher, os]);

  /** Dragging across the empty desktop draws a box that selects icons. */
  const startBand = (e: React.PointerEvent) => {
    if (e.button !== 0 || e.pointerType !== "mouse" || (e.target as HTMLElement).closest(".win, .panel, .dock, .over, .icons button, .deskmenu, .toast, .lock")) return;
    const { clientX: x0, clientY: y0 } = e;
    setPicked([]);
    const move = (m: PointerEvent) => {
      const b = { x: Math.min(x0, m.clientX), y: Math.min(y0, m.clientY), w: Math.abs(m.clientX - x0), h: Math.abs(m.clientY - y0) };
      if (Math.max(b.w, b.h) < 5) return;
      setBand(b);
      setPicked(
        [...document.querySelectorAll<HTMLElement>(".icons button")]
          .filter((el) => {
            const r = el.getBoundingClientRect();
            return r.width && r.left < b.x + b.w && r.right > b.x && r.top < b.y + b.h && r.bottom > b.y;
          })
          .map((el) => el.dataset.icon!),
      );
    };
    const stop = () => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", stop);
      window.removeEventListener("pointercancel", stop);
      setBand(null);
    };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", stop);
    window.addEventListener("pointercancel", stop);
  };

  const running = useMemo(() => wins.map((w) => ({ app: w.app, title: titleOf(w), z: w.z, ws: w.ws, min: w.min })), [wins]);
  const toConsole = useCallback(() => setPhase("tty"), []);
  const powerOn = useCallback(() => setPhase("boot"), []);
  const lines = useMemo(() => bootLines(info.build), [info.build]);

  return (
    <OsContext.Provider value={os}>
      <RunningContext.Provider value={running}>
      {(phase === "server" || phase === "boot") && <Log lines={lines} action="continue" active={phase === "boot"} onContinue={toConsole} />}
      {phase === "off" && <Log lines={shutdownLines} action="power back on" active onContinue={powerOn} />}
      {phase === "tty" && <Terminal tty />}

      <div
        className="desk"
        data-view={overview ? (overview.apps || searching ? "apps" : "windows") : undefined}
        onPointerDown={startBand}
        onContextMenu={(e) => {
          // Inside windows the browser's own menu is more useful.
          if ((e.target as HTMLElement).closest(".win, .panel, .dock, .over, .lock")) return;
          const idle = !showing(wins, ws).length;
          os.menu(e, [
            { label: "Search", keys: "Ctrl K", run: () => openOverview(false) },
            { label: "Open in Terminal", run: () => os.open("terminal") },
            null,
            { label: "Tile windows", keys: "Alt T", run: tileAll, off: idle },
            { label: "Show the desktop", keys: "Alt D", run: showDesktop, off: idle },
            null,
            { label: "Next background", run: nextWallpaper },
            { label: "Settings", run: () => os.open("settings") },
          ]);
        }}
      >
        <h1 className="sr-only">
          {profile.name}, {profile.role}
        </h1>
        <Wallpaper />
        <Panel ws={ws} onWorkspace={goTo} notices={notices} onDismiss={dismiss} overview={!!overview} popup={popup} setPopup={setPopup} onActivities={() => (overview ? closeOverview() : openOverview(false))} />
        <main>
          <ul className="icons">
            {appIds.map((id) => (
              <li key={id} data-shortcut={SHORTCUTS.includes(id) || undefined}>
                <DeskIcon id={id} picked={picked.includes(id)} />
              </li>
            ))}
          </ul>
          <p className="sign">
            <b>{profile.name}</b>
            {profile.role}
          </p>
          {overview && <Overview ws={ws} onWorkspace={goTo} showApps={overview.apps} onSearching={setSearching} onClose={closeOverview} />}
          {wins.map((w) => {
            const { View } = apps[w.app];
            return (
              <Window
                key={w.app}
                win={w}
                active={w === top}
                title={titleOf(w)}
                preview={overview?.at[w.app]}
                away={w.ws - ws}
                onMove={(to) => setDesk((d) => ({ wins: d.wins.map((x) => (x.app === w.app ? { ...x, ws: to } : x)), ws: to }))}
                onFocus={() => {
                  if (overview) closeOverview();
                  if (w !== top) os.open(w.app);
                }}
                onChange={(p) => patch(w.app, p)}
                onMinimise={() => minimise(w.app)}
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
            if (running) minimise(app);
            else os.open(app);
          }}
        />
        {band && <div className="band" style={{ left: band.x, top: band.y, width: band.w, height: band.h }} />}
        {toast && popup !== "calendar" && <Toast key={toast.id} notice={toast} onHide={hideToast} onClose={() => dismiss(toast.id)} />}
        {switcher && (
          <ul className="switcher" aria-label="Windows">
            {switcher.list.map((id, i) => (
              <li key={id} aria-current={i === switcher.at ? "true" : undefined}>
                <AppIcon id={id} size={72} />
                <span>{running.find((w) => w.app === id)?.title}</span>
              </li>
            ))}
          </ul>
        )}
        {menuAt && <Menu menu={menuAt} onClose={() => setMenuAt(null)} />}
        {locked && <LockScreen onUnlock={unlock} />}
        <div className="shade" aria-hidden="true" />
      </div>
      </RunningContext.Provider>
    </OsContext.Provider>
  );
}
