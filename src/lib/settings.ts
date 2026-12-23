/**
 * How the desktop looks, kept as attributes on <html> so CSS can use them and
 * an inline script can restore them before anything paints:
 *   data-windows  "dark", or absent for light
 *   data-wallpaper    a wallpaper id, or absent for the first one
 *   data-night    present while Night Light is on
 *   data-dim      brightness in percent, or absent for full
 * With nothing saved, windows follow the visitor's system theme.
 */
export const WALLPAPERS = [
  { id: "rover", name: "Rover" },
  { id: "dusk", name: "Dusk" },
  { id: "jade", name: "Jade" },
  { id: "warehouse", name: "Warehouse, live" },
] as const;
export type Wallpaper = (typeof WALLPAPERS)[number]["id"];
export type Settings = { windows: "light" | "dark"; wallpaper: Wallpaper; night: boolean; brightness: number };

const KEY = "anas-os-settings";

export const settingsInitScript = `(function(){var s={};try{s=JSON.parse(localStorage.getItem("${KEY}"))||{};}catch(e){}var d=document.documentElement;if((s.windows||(matchMedia("(prefers-color-scheme: dark)").matches?"dark":"light"))==="dark")d.setAttribute("data-windows","dark");if(s.wallpaper&&s.wallpaper!=="rover")d.setAttribute("data-wallpaper",s.wallpaper);if(s.night)d.setAttribute("data-night","");if(s.brightness<100){d.setAttribute("data-dim",s.brightness);d.style.setProperty("--bright",s.brightness+"%");}})();`;

export const getWindows = (): Settings["windows"] => (document.documentElement.getAttribute("data-windows") === "dark" ? "dark" : "light");
export function getWallpaper(): Wallpaper {
  const id = document.documentElement.getAttribute("data-wallpaper");
  return WALLPAPERS.find((w) => w.id === id)?.id ?? "rover";
}

export const getNight = () => document.documentElement.hasAttribute("data-night");
export const getBrightness = () => Number(document.documentElement.getAttribute("data-dim") ?? 100);

export function subscribeSettings(onChange: () => void) {
  const mo = new MutationObserver(onChange);
  mo.observe(document.documentElement, { attributes: true, attributeFilter: ["data-windows", "data-wallpaper", "data-night", "data-dim"] });
  return () => mo.disconnect();
}

export function saveSettings(patch: Partial<Settings>) {
  const root = document.documentElement;
  const next: Settings = { windows: getWindows(), wallpaper: getWallpaper(), night: getNight(), brightness: getBrightness(), ...patch };
  root.toggleAttribute("data-windows", false);
  if (next.windows === "dark") root.setAttribute("data-windows", "dark");
  if (next.wallpaper === "rover") root.removeAttribute("data-wallpaper");
  else root.setAttribute("data-wallpaper", next.wallpaper);
  root.toggleAttribute("data-night", next.night);
  if (next.brightness < 100) root.setAttribute("data-dim", String(next.brightness));
  else root.removeAttribute("data-dim");
  root.style.setProperty("--bright", `${next.brightness}%`);
  try {
    localStorage.setItem(KEY, JSON.stringify(next));
  } catch {
    // Storage is off: the choice lasts until the page is closed.
  }
}
