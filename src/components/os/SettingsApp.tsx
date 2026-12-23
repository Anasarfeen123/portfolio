"use client";

import { Check, Info, Keyboard, Monitor, Palette, PanelLeft, type LucideIcon } from "lucide-react";
import { useState, useSyncExternalStore } from "react";
import { projects } from "@/data/portfolio";
import { ACCENTS, WALLPAPERS, getAccent, getAutohide, getBrightness, getDock, getNight, getWallpaper, getWindows, saveSettings, subscribeSettings, type Accent } from "@/lib/settings";
import { useOs } from "./context";
import { AppIcon } from "./icons";
import { Drawing } from "./Wallpaper";

export const useWindows = () => useSyncExternalStore(subscribeSettings, getWindows, () => "light" as const);
export const useBrightness = () => useSyncExternalStore(subscribeSettings, getBrightness, () => 100);
export const useNight = () => useSyncExternalStore(subscribeSettings, getNight, () => false);

const KEYS: [string[], string][] = [
  [["Ctrl", "K"], "Open the overview and search"],
  [["Alt", "`"], "Switch windows: hold Alt, tap ` to move along"],
  [["Ctrl", "Alt", "← →"], "Change workspace"],
  [["Alt", "M"], "Maximise, or restore"],
  [["Alt", "Q"], "Close the window"],
  [["Alt", "T"], "Tile all windows"],
  [["Alt", "D"], "Show the desktop"],
  [["Alt", "L"], "Lock the screen"],
];

const PAGES: [string, LucideIcon, () => React.ReactNode][] = [
  ["Appearance", Palette, Appearance],
  ["Dock", PanelLeft, DockPage],
  ["Display", Monitor, Display],
  ["Keyboard", Keyboard, Keys],
  ["About", Info, About],
];

export function SettingsApp() {
  const [page, setPage] = useState("Appearance");
  const Page = PAGES.find(([name]) => name === page)![2];
  return (
    <div className="prefs">
      <nav className="fm__side" aria-label="Settings">
        {PAGES.map(([name, Icon]) => (
          <button key={name} type="button" aria-current={page === name ? "page" : undefined} onClick={() => setPage(name)}>
            <Icon size={16} /> {name}
          </button>
        ))}
      </nav>
      <div className="prefs__page" key={page}>
        <Page />
      </div>
    </div>
  );
}

const ACCENT_NAMES: Record<Accent, string> = {
  orange: "Orange", olive: "Olive", viridian: "Viridian", prussiangreen: "Prussian green", blue: "Blue", purple: "Purple", magenta: "Magenta", red: "Red",
};

function Appearance() {
  const accent = useSyncExternalStore(subscribeSettings, getAccent, () => "orange" as const);
  const windows = useWindows();
  const wallpaper = useSyncExternalStore(subscribeSettings, getWallpaper, () => "rover" as const);
  return (
    <>
      <h3 id="pref-windows">Style</h3>
      <div className="prefs__row" role="group" aria-labelledby="pref-windows">
        {(["light", "dark"] as const).map((w) => (
          <button key={w} type="button" aria-pressed={windows === w} onClick={() => saveSettings({ windows: w })}>
            <i className="prefs__win" data-look={w} />
            {w === "light" ? "Light" : "Dark"}
          </button>
        ))}
      </div>
      <h3 id="pref-accent">Accent colour</h3>
      <div className="prefs__accents" role="group" aria-labelledby="pref-accent">
        {ACCENTS.map((a) => (
          <button key={a} type="button" data-accent={a} aria-label={ACCENT_NAMES[a]} title={ACCENT_NAMES[a]} aria-pressed={accent === a} onClick={() => saveSettings({ accent: a })}>
            {accent === a && <Check size={18} strokeWidth={3} />}
          </button>
        ))}
      </div>
      <h3 id="pref-wallpaper">Background</h3>
      <div className="prefs__row" role="group" aria-labelledby="pref-wallpaper">
        {WALLPAPERS.map((f) => (
          <button key={f.id} type="button" aria-pressed={wallpaper === f.id} onClick={() => saveSettings({ wallpaper: f.id })}>
            <i className="prefs__wall" data-wallpaper={f.id}>
              {f.id !== "warehouse" && <Drawing id={f.id} />}
            </i>
            {f.name}
          </button>
        ))}
      </div>
    </>
  );
}

function DockPage() {
  const side = useSyncExternalStore(subscribeSettings, getDock, () => "left" as const);
  const autohide = useSyncExternalStore(subscribeSettings, getAutohide, () => false);
  return (
    <>
      <h3>Dock</h3>
      <div className="rows">
        <label>
          <span>
            Auto-hide the dock
            <small>It comes back when the pointer touches the edge</small>
          </span>
          <input type="checkbox" role="switch" className="switch" checked={autohide} onChange={(e) => saveSettings({ autohide: e.target.checked })} />
        </label>
        <label>
          Position on screen
          <select value={side} onChange={(e) => saveSettings({ dock: e.target.value as "left" | "bottom" })}>
            <option value="left">Left</option>
            <option value="bottom">Bottom</option>
          </select>
        </label>
        <div>
          <span>
            Pinned apps
            <small>Right-click an app in the dock to pin or unpin it</small>
          </span>
          <button type="button" className="btn" onClick={() => saveSettings({ pins: null })}>
            Reset
          </button>
        </div>
      </div>
    </>
  );
}

function Display() {
  const brightness = useBrightness();
  const night = useNight();
  return (
    <>
      <h3>Display</h3>
      <div className="rows">
        <label>
          Brightness
          <input type="range" min={40} max={100} value={brightness} onChange={(e) => saveSettings({ brightness: Number(e.target.value) })} />
        </label>
        <label>
          <span>
            Night Light
            <small>Warmer colours, easier on the eyes in the dark</small>
          </span>
          <input type="checkbox" role="switch" className="switch" checked={night} onChange={(e) => saveSettings({ night: e.target.checked })} />
        </label>
      </div>
    </>
  );
}

function Keys() {
  return (
    <>
      <h3>Keyboard shortcuts</h3>
      <dl className="rows">
        {KEYS.map(([keys, what]) => (
          <div key={what}>
            <dt>{what}</dt>
            <dd>
              {keys.map((k) => (
                <kbd key={k}>{k}</kbd>
              ))}
            </dd>
          </div>
        ))}
      </dl>
      <p>Drag a window to the left or right edge for half the screen, or to the top to fill it.</p>
    </>
  );
}

function About() {
  const { info, open } = useOs();
  const facts: [string, string][] = [
    ["Device name", "anasarfeen.dev"],
    ["Operating system", "A website dressed as Linux"],
    ["Kernel", `Next.js${info.build ? `, build ${info.build}` : ""}`],
    ["Processor", `Yours, ${navigator.hardwareConcurrency ?? "?"} threads`],
    ["Screen", `${window.innerWidth} × ${window.innerHeight}`],
    ["Installed projects", String(projects.length)],
  ];
  return (
    <>
      <div className="prefs__about">
        <AppIcon id="site" size={84} />
      </div>
      <dl className="rows">
        {facts.map(([k, v]) => (
          <div key={k}>
            <dt>{k}</dt>
            <dd>{v}</dd>
          </div>
        ))}
      </dl>
      <button type="button" className="btn" onClick={() => open("site")}>
        How this site was made
      </button>
    </>
  );
}
