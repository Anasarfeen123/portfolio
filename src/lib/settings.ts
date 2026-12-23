/**
 * How the desktop looks, kept as attributes on <html> so CSS can use them and
 * an inline script can restore them before anything paints:
 *   data-windows  "dark", or absent for light
 *   data-wallpaper    a wallpaper id, or absent for the first one
 * With nothing saved, windows follow the visitor's system theme.
 */
export const WALLPAPERS = [
  { id: "rover", name: "Rover" },
  { id: "dusk", name: "Dusk" },
  { id: "jade", name: "Jade" },
  { id: "warehouse", name: "Warehouse, live" },
] as const;
export type Wallpaper = (typeof WALLPAPERS)[number]["id"];
export type Settings = { windows: "light" | "dark"; wallpaper: Wallpaper };

const KEY = "anas-os-settings";

export const settingsInitScript = `(function(){var s={};try{s=JSON.parse(localStorage.getItem("${KEY}"))||{};}catch(e){}var d=document.documentElement;if((s.windows||(matchMedia("(prefers-color-scheme: dark)").matches?"dark":"light"))==="dark")d.setAttribute("data-windows","dark");if(s.wallpaper&&s.wallpaper!=="rover")d.setAttribute("data-wallpaper",s.wallpaper);})();`;

export const getWindows = (): Settings["windows"] => (document.documentElement.getAttribute("data-windows") === "dark" ? "dark" : "light");
export function getWallpaper(): Wallpaper {
  const id = document.documentElement.getAttribute("data-wallpaper");
  return WALLPAPERS.find((w) => w.id === id)?.id ?? "rover";
}

export function subscribeSettings(onChange: () => void) {
  const mo = new MutationObserver(onChange);
  mo.observe(document.documentElement, { attributes: true, attributeFilter: ["data-windows", "data-wallpaper"] });
  return () => mo.disconnect();
}

export function saveSettings(patch: Partial<Settings>) {
  const root = document.documentElement;
  const next: Settings = { windows: getWindows(), wallpaper: getWallpaper(), ...patch };
  root.toggleAttribute("data-windows", false);
  if (next.windows === "dark") root.setAttribute("data-windows", "dark");
  if (next.wallpaper === "rover") root.removeAttribute("data-wallpaper");
  else root.setAttribute("data-wallpaper", next.wallpaper);
  try {
    localStorage.setItem(KEY, JSON.stringify(next));
  } catch {
    // Storage is off: the choice lasts until the page is closed.
  }
}
