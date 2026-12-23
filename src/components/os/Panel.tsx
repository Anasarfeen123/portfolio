"use client";

import { ChevronLeft, ChevronRight, Image as ImageIcon, Mail, Maximize, Moon, Power, RotateCcw, Settings, Volume2, Wifi } from "lucide-react";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { WALLPAPERS, getWallpaper, saveSettings } from "@/lib/settings";
import { useOs } from "./context";
import { useWindows } from "./SettingsApp";

export type Popup = "system" | "calendar" | null;

const everySecond = (cb: () => void) => {
  const id = window.setInterval(cb, 1000);
  return () => window.clearInterval(id);
};
/** The current minute, or null on the server, where there is no "now". */
const useMinute = () => useSyncExternalStore(everySecond, () => Math.floor(Date.now() / 60_000), () => null);

/** The bar along the top: Activities, clock, and the system menu. */
export function Panel({ overview, popup, setPopup, onActivities }: { overview: boolean; popup: Popup; setPopup: (p: Popup) => void; onActivities: () => void }) {
  const ref = useRef<HTMLElement>(null);

  useEffect(() => {
    if (!popup) return;
    const outside = (e: PointerEvent) => {
      if (!ref.current?.contains(e.target as Node)) setPopup(null);
    };
    const esc = (e: KeyboardEvent) => {
      if (e.key === "Escape") setPopup(null);
    };
    window.addEventListener("pointerdown", outside, true);
    window.addEventListener("keydown", esc);
    window.addEventListener("blur", close);
    function close() {
      setPopup(null); // a click inside an embedded page
    }
    return () => {
      window.removeEventListener("pointerdown", outside, true);
      window.removeEventListener("keydown", esc);
      window.removeEventListener("blur", close);
    };
  }, [popup, setPopup]);

  const toggle = (p: Popup) => setPopup(popup === p ? null : p);

  return (
    <header className="panel" ref={ref}>
      <button type="button" className="panel__btn" aria-expanded={overview} title="Overview and search (Ctrl K)" onClick={onActivities}>
        Activities
      </button>
      <Clock open={popup === "calendar"} onToggle={() => toggle("calendar")} />
      <button type="button" className="panel__btn panel__tray" aria-label="System menu" aria-expanded={popup === "system"} onClick={() => toggle("system")}>
        <Wifi size={16} />
        <Volume2 size={16} />
        <Power size={15} />
      </button>
      {popup === "system" && <SystemMenu onDone={() => setPopup(null)} />}
    </header>
  );
}

const fullscreenChange = (cb: () => void) => {
  document.addEventListener("fullscreenchange", cb);
  return () => document.removeEventListener("fullscreenchange", cb);
};

function SystemMenu({ onDone }: { onDone: () => void }) {
  const os = useOs();
  const dark = useWindows() === "dark";
  const full = useSyncExternalStore(fullscreenChange, () => !!document.fullscreenElement, () => false);
  const run = (fn: () => void) => () => {
    onDone();
    fn();
  };
  const next = () => saveSettings({ wallpaper: WALLPAPERS[(WALLPAPERS.findIndex((w) => w.id === getWallpaper()) + 1) % WALLPAPERS.length].id });
  return (
    <div className="sys">
      <div className="sys__top">
        <button type="button" aria-label="Settings" title="Settings" onClick={run(() => os.open("settings"))}>
          <Settings size={17} />
        </button>
        <span />
        <button type="button" aria-label="Restart" title="Restart" onClick={run(os.reboot)}>
          <RotateCcw size={16} />
        </button>
        <button type="button" aria-label="Shut down" title="Shut down" onClick={run(os.shutdown)}>
          <Power size={16} />
        </button>
      </div>
      <div className="sys__tiles">
        <button type="button" aria-pressed={dark} onClick={() => saveSettings({ windows: dark ? "light" : "dark" })}>
          <Moon size={17} /> Dark Style
        </button>
        <button type="button" onClick={next}>
          <ImageIcon size={17} /> Background
        </button>
        {/* iPhones can't put a page in full screen. */}
        {document.fullscreenEnabled && (
          <button type="button" aria-pressed={full} onClick={() => void (full ? document.exitFullscreen() : document.documentElement.requestFullscreen()).catch(() => {})}>
            <Maximize size={17} /> Full Screen
          </button>
        )}
        <button type="button" onClick={run(() => os.open("contact"))}>
          <Mail size={17} /> Contact me
        </button>
      </div>
    </div>
  );
}

function Clock({ open, onToggle }: { open: boolean; onToggle: () => void }) {
  const minute = useMinute();
  if (minute === null) return <span className="panel__clock" />;
  const now = new Date(minute * 60_000);
  const time = (timeZone?: string) => now.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit", timeZone });
  return (
    <>
      <button type="button" className="panel__btn panel__clock" aria-expanded={open} aria-label={`${time()}, open calendar`} onClick={onToggle}>
        <span className="panel__day">{now.toLocaleDateString("en-GB", { day: "numeric", month: "short" })}</span> {time()}
      </button>
      {open && (
        <div className="calendar">
          <p>
            <b>{now.toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long" })}</b>
            <br />
            It&apos;s {time("Asia/Kolkata")} in Chennai, where I am.
          </p>
          <Month today={now} />
        </div>
      )}
    </>
  );
}

function Month({ today }: { today: Date }) {
  const [offset, setOffset] = useState(0);
  const first = new Date(today.getFullYear(), today.getMonth() + offset, 1);
  const lead = (first.getDay() + 6) % 7; // weeks start on Monday
  const days = new Date(first.getFullYear(), first.getMonth() + 1, 0).getDate();
  return (
    <>
      <div className="calendar__head">
        <button type="button" aria-label="Previous month" onClick={() => setOffset((o) => o - 1)}>
          <ChevronLeft size={16} />
        </button>
        <span aria-live="polite">{first.toLocaleDateString("en-GB", { month: "long", year: "numeric" })}</span>
        <button type="button" aria-label="Next month" onClick={() => setOffset((o) => o + 1)}>
          <ChevronRight size={16} />
        </button>
      </div>
      <div className="calendar__grid">
        {["Mo", "Tu", "We", "Th", "Fr", "Sa", "Su"].map((d) => (
          <b key={d}>{d}</b>
        ))}
        {Array.from({ length: days }, (_, i) => (
          <span key={i} style={i === 0 ? { gridColumnStart: lead + 1 } : undefined} aria-current={offset === 0 && i + 1 === today.getDate() ? "date" : undefined}>
            {i + 1}
          </span>
        ))}
      </div>
    </>
  );
}
