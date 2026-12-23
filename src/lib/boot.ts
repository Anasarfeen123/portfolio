/**
 * Which screen the site is on, kept in one place: `data-phase` on <html>.
 *   "boot"     the startup log
 *   "tty"      the text console with the greeting
 *   "off"      the shutdown log
 *   (absent)   the desktop
 * It lives on <html> so an inline script can set it before first paint, and
 * the server-rendered desktop never flashes ahead of the boot screen.
 */
export type Phase = "boot" | "tty" | "desktop" | "off";

const KEY = "anas-os-booted";

/** Boots once per tab, on the home page only. Links to a project or any other
 * page open straight on the desktop, and so does reduced motion. If the app
 * hasn't taken over within 8s the boot screen is dropped, so nobody is stuck. */
export const bootInitScript = `(function(){try{if(location.pathname!=="/"||sessionStorage.getItem("${KEY}")||matchMedia("(prefers-reduced-motion: reduce)").matches)return;var d=document.documentElement;d.setAttribute("data-phase","boot");setTimeout(function(){if(!d.hasAttribute("data-ready"))d.removeAttribute("data-phase");},8000);}catch(e){}})();`;

export function setPhase(phase: Phase) {
  const root = document.documentElement;
  if (phase === "desktop") {
    root.removeAttribute("data-phase");
    try {
      window.sessionStorage.setItem(KEY, "1");
    } catch {
      // No sessionStorage: the boot log will simply play again next time.
    }
  } else {
    root.setAttribute("data-phase", phase);
  }
}

export function getPhase(): Phase {
  return (document.documentElement.getAttribute("data-phase") as Phase | null) ?? "desktop";
}

export function subscribePhase(onChange: () => void) {
  const mo = new MutationObserver(onChange);
  mo.observe(document.documentElement, { attributes: true, attributeFilter: ["data-phase"] });
  return () => mo.disconnect();
}
