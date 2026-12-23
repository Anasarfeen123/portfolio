"use client";

import { useSyncExternalStore } from "react";
import { WALLPAPERS, getWallpaper, getWindows, saveSettings, subscribeSettings } from "@/lib/settings";

export const useWindows = () => useSyncExternalStore(subscribeSettings, getWindows, () => "light" as const);

const KEYS: [string[], string][] = [
  [["Ctrl", "K"], "Open the overview and search"],
  [["Alt", "`"], "Switch to the next window"],
  [["Alt", "M"], "Maximise, or restore"],
  [["Alt", "Q"], "Close the window"],
  [["Alt", "T"], "Tile all windows"],
  [["Alt", "D"], "Show the desktop"],
];

export function SettingsApp() {
  const windows = useWindows();
  const wallpaper = useSyncExternalStore(subscribeSettings, getWallpaper, () => "rover" as const);
  return (
    <div className="doc prefs">
      <h3 id="pref-windows">Style</h3>
      <div className="prefs__row" role="group" aria-labelledby="pref-windows">
        {(["light", "dark"] as const).map((w) => (
          <button key={w} type="button" aria-pressed={windows === w} onClick={() => saveSettings({ windows: w })}>
            <i className="prefs__win" data-look={w} />
            {w === "light" ? "Light" : "Dark"}
          </button>
        ))}
      </div>
      <h3 id="pref-wallpaper">Background</h3>
      <div className="prefs__row" role="group" aria-labelledby="pref-wallpaper">
        {WALLPAPERS.map((f) => (
          <button key={f.id} type="button" aria-pressed={wallpaper === f.id} onClick={() => saveSettings({ wallpaper: f.id })}>
            <i className="prefs__wall" data-wallpaper={f.id} />
            {f.name}
          </button>
        ))}
      </div>
      <div className="prefs__keys">
      <h3>Keyboard</h3>
      <dl>
        {KEYS.map(([keys, what]) => (
          <div key={what}>
            <dt>
              {keys.map((k) => (
                <kbd key={k}>{k}</kbd>
              ))}
            </dt>
            <dd>{what}</dd>
          </div>
        ))}
      </dl>
      <p>Drag a window to the left or right edge for half the screen, or to the top to fill it.</p>
      </div>
    </div>
  );
}
