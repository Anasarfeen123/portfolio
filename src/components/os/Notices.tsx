"use client";

import { X } from "lucide-react";
import { useEffect } from "react";
import { apps } from "./apps";
import { useOs, type Notice } from "./context";
import { AppIcon } from "./icons";

export function NoticeCard({ notice: n, onClose }: { notice: Notice; onClose: () => void }) {
  const { open } = useOs();
  return (
    <div className="notice">
      <button
        type="button"
        onClick={() => {
          onClose();
          open(n.opens ?? n.app);
        }}
      >
        <AppIcon id={n.app} size={36} />
        <span>
          <small>
            {apps[n.app].title}, {n.time}
          </small>
          <b>{n.title}</b>
          {n.body}
        </span>
      </button>
      <button type="button" aria-label={`Dismiss: ${n.title}`} onClick={onClose}>
        <X size={14} />
      </button>
    </div>
  );
}

/** A notification sliding in under the clock. It leaves by itself, but stays
 * in the list you get by clicking the clock. */
export function Toast({ notice, onHide, onClose }: { notice: Notice; onHide: () => void; onClose: () => void }) {
  useEffect(() => {
    const id = window.setTimeout(onHide, 7000);
    return () => window.clearTimeout(id);
  }, [onHide]);
  return (
    <div className="toast" role="status">
      <NoticeCard notice={notice} onClose={onClose} />
    </div>
  );
}
