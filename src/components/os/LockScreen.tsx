"use client";

import { useEffect, useRef } from "react";
import { profile } from "@/data/portfolio";
import { useMinute } from "./Panel";

/** Any key or click unlocks: there is nothing here to protect. */
export function LockScreen({ onUnlock }: { onUnlock: () => void }) {
  const ref = useRef<HTMLButtonElement>(null);
  const minute = useMinute();
  const now = new Date((minute ?? 0) * 60_000);

  useEffect(() => {
    ref.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (["Alt", "Control", "Shift", "Meta"].includes(e.key)) return;
      e.preventDefault();
      e.stopPropagation();
      onUnlock();
    };
    window.addEventListener("keydown", onKey, true);
    return () => window.removeEventListener("keydown", onKey, true);
  }, [onUnlock]);

  return (
    <button ref={ref} type="button" className="lock" aria-label="Unlock" onClick={onUnlock}>
      <time>{now.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" })}</time>
      <span>{now.toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long" })}</span>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={profile.avatar} alt="" width={96} height={96} />
      <b>{profile.name}</b>
      <span>Click or press any key to unlock</span>
    </button>
  );
}
