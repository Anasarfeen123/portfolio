/**
 * How the desktop looks, kept as attributes on <html> so CSS can use them and
 * an inline script can restore them before anything paints. An attribute is
 * absent while its setting is at the default:
 *   data-windows    "dark" (with nothing saved, follows the system theme)
 *   data-wallpaper  a wallpaper id
 *   data-accent     an accent colour id
 *   data-night      present while Night Light is on
 *   data-dim        brightness in percent
 *   data-dock-side  "bottom"
 *   data-autohide   present while the dock hides itself
 *   data-pins       apps pinned to the dock, comma separated
 */
export const WALLPAPERS = [
  { id: "rover", name: "Dunes" },
  { id: "dusk", name: "Golden hour" },
  { id: "jade", name: "Jade" },
  { id: "night", name: "Moonlight" },
  { id: "mascot", name: "Rover" },
  { id: "warehouse", name: "Warehouse, live" },
] as const;
/** Ubuntu's accents. The colours themselves are in os.css. */
export const ACCENTS = ["orange", "olive", "viridian", "prussiangreen", "blue", "purple", "magenta", "red"] as const;
export type Wallpaper = (typeof WALLPAPERS)[number]["id"];
export type Accent = (typeof ACCENTS)[number];
export type Settings = {
  windows: "light" | "dark";
  wallpaper: Wallpaper;
  accent: Accent;
  night: boolean;
  brightness: number;
  dock: "left" | "bottom";
  autohide: boolean;
  /** null for the pins the site comes with. */
  pins: string | null;
};

const KEY = "anas-os-settings";

export const settingsInitScript = `(function(){var s={};try{s=JSON.parse(localStorage.getItem("${KEY}"))||{};}catch(e){}var d=document.documentElement;function a(k,v){d.setAttribute("data-"+k,v);}if((s.windows||(matchMedia("(prefers-color-scheme: dark)").matches?"dark":"light"))==="dark")a("windows","dark");if(s.wallpaper&&s.wallpaper!=="rover")a("wallpaper",s.wallpaper);if(s.accent&&s.accent!=="orange")a("accent",s.accent);if(s.night)a("night","");if(s.brightness<100){a("dim",s.brightness);d.style.setProperty("--bright",s.brightness+"%");}if(s.dock==="bottom")a("dock-side","bottom");if(s.autohide)a("autohide","");if(typeof s.pins==="string")a("pins",s.pins);})();`;

const read = (name: string) => document.documentElement.getAttribute(`data-${name}`);

export const getWindows = (): Settings["windows"] => (read("windows") === "dark" ? "dark" : "light");
export const getWallpaper = (): Wallpaper => WALLPAPERS.find((w) => w.id === read("wallpaper"))?.id ?? "rover";
export const getAccent = (): Accent => ACCENTS.find((a) => a === read("accent")) ?? "orange";
export const getNight = () => read("night") !== null;
export const getBrightness = () => Number(read("dim") ?? 100);
export const getDock = (): Settings["dock"] => (read("dock-side") === "bottom" ? "bottom" : "left");
export const getAutohide = () => read("autohide") !== null;
export const getPins = () => read("pins");

export function subscribeSettings(onChange: () => void) {
  const mo = new MutationObserver(onChange);
  const names = ["windows", "wallpaper", "accent", "night", "dim", "dock-side", "autohide", "pins"];
  mo.observe(document.documentElement, { attributes: true, attributeFilter: names.map((n) => `data-${n}`) });
  return () => mo.disconnect();
}

export function nextWallpaper() {
  saveSettings({ wallpaper: WALLPAPERS[(WALLPAPERS.findIndex((w) => w.id === getWallpaper()) + 1) % WALLPAPERS.length].id });
}

export function saveSettings(patch: Partial<Settings>) {
  const next: Settings = {
    windows: getWindows(), wallpaper: getWallpaper(), accent: getAccent(), night: getNight(), brightness: getBrightness(),
    dock: getDock(), autohide: getAutohide(), pins: getPins(), ...patch,
  };
  const root = document.documentElement;
  const write = (name: string, value: string | null) => (value === null ? root.removeAttribute(`data-${name}`) : root.setAttribute(`data-${name}`, value));
  write("windows", next.windows === "dark" ? "dark" : null);
  write("wallpaper", next.wallpaper === "rover" ? null : next.wallpaper);
  write("accent", next.accent === "orange" ? null : next.accent);
  write("night", next.night ? "" : null);
  write("dim", next.brightness < 100 ? String(next.brightness) : null);
  write("dock-side", next.dock === "bottom" ? "bottom" : null);
  write("autohide", next.autohide ? "" : null);
  write("pins", next.pins);
  root.style.setProperty("--bright", `${next.brightness}%`);
  try {
    localStorage.setItem(KEY, JSON.stringify(next));
  } catch {
    // Storage is off: the choice lasts until the page is closed.
  }
}
