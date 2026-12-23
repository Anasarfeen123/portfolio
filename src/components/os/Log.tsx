"use client";

import { useEffect, useRef } from "react";
import { projects } from "@/data/portfolio";

export type LogLine = { status?: "ok" | "error"; text: string };

const featured = projects.filter((p) => p.featured).length;

/** Numbers are real; the agent's behaviour is only typical. */
export const bootLines = (build: string | null): LogLine[] => [
  { status: "ok", text: `Starting anasarfeen.dev${build ? `, build ${build}` : ""}` },
  { status: "ok", text: `Found ${projects.length} projects, ${featured} worth showing first` },
  { text: "Waking the rover . . ." },
  { status: "error", text: "Rover hit a shelf" },
  { status: "ok", text: "Penalty applied, trying again" },
  { text: ". . ." },
  { status: "error", text: "Rover hit a different shelf" },
  { status: "ok", text: "Calling this exploration" },
  { text: ". . ." },
  { status: "ok", text: "Rover found the exit" },
  { status: "ok", text: "Rover says it was never lost" },
];

export const shutdownLines: LogLine[] = [
  { text: "Closing windows . . ." },
  { status: "ok", text: "Terminal closed" },
  { status: "error", text: "Snake is refusing to quit" },
  { status: "ok", text: "Snake hit a wall" },
  { text: "Parking the rover . . ." },
  { status: "ok", text: "Rover parked, mostly between the lines" },
  { status: "ok", text: "Thanks for stopping by" },
];

/**
 * The full-screen status log for boot and shutdown. Lines are timed in CSS, so
 * the server-rendered boot log starts before React does. Enter, Space, Escape,
 * a click or a tap continues at any point.
 */
export function Log({ lines, action, active, onContinue }: { lines: LogLine[]; action: string; active: boolean; onContinue: () => void }) {
  const buttonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!active) return;
    buttonRef.current?.focus({ preventScroll: true });
    const onKey = (e: KeyboardEvent) => {
      if (e.repeat || !["Enter", " ", "Escape"].includes(e.key)) return;
      e.preventDefault();
      onContinue();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [active, onContinue]);

  return (
    <div className="log" onClick={onContinue}>
      <div aria-hidden="true">
        {lines.map((l, i) => (
          <p key={i} className="log__line" style={{ "--i": i } as React.CSSProperties}>
            <Status status={l.status} />
            <span>{l.text}</span>
          </p>
        ))}
      </div>
      <button ref={buttonRef} type="button" className="log__line log__continue" style={{ "--i": lines.length } as React.CSSProperties}>
        <Status status="ok" />
        <span>
          <span className="log__keys">Press ENTER to {action}</span>
          <span className="log__touch">Tap anywhere to {action}</span>
          <span className="cursor" aria-hidden="true" />
        </span>
      </button>
    </div>
  );
}

function Status({ status }: { status?: "ok" | "error" }) {
  return (
    <span className="log__status" data-status={status} aria-hidden="true">
      {status && (
        <>
          [<b>{status === "ok" ? "OK" : "ERROR"}</b>]
        </>
      )}
    </span>
  );
}
