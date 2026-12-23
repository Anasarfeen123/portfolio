"use client";

import { Search } from "lucide-react";
import { useContext, useEffect, useRef, useState } from "react";
import { demos } from "@/data/demos";
import { projects } from "@/data/portfolio";
import { appIds, apps } from "./apps";
import { WORKSPACES } from "./area";
import { RunningContext, useOs, type AppId } from "./context";
import { AppIcon } from "./icons";

type Hit = { key: string; app: AppId; arg?: string; title: string; note: string; text: string };

const EVERYTHING: Hit[] = [
  ...appIds.map((id) => ({ key: id, app: id, title: apps[id].title, note: "App", text: apps[id].title })),
  ...projects.map((p) => ({ key: `p-${p.id}`, app: "projects" as const, arg: p.id, title: p.title.split(" – ")[0], note: "Project", text: `${p.title} ${p.signal} ${p.technologies.join(" ")}` })),
  ...demos.map((d) => ({ key: `d-${d.id}`, app: "browser" as const, arg: d.id, title: d.title, note: "Live demo", text: `${d.title} ${d.blurb}` })),
];

/** Lower case, without accents, so "resume" finds "Résumé". */
const plain = (s: string) => s.normalize("NFD").replace(/\p{M}/gu, "").trim().toLowerCase();

function search(query: string): Hit[] {
  const q = plain(query);
  if (!q) return [];
  const rank = (h: Hit) => {
    const t = plain(h.title);
    return t.startsWith(q) ? 0 : t.includes(q) ? 1 : plain(h.text).includes(q) ? 2 : 9;
  };
  return EVERYTHING.map((h) => ({ h, r: rank(h) }))
    .filter((x) => x.r < 9)
    .sort((a, b) => a.r - b.r)
    .slice(0, 8)
    .map((x) => x.h);
}

/** Activities: a search box over the open windows, or over every app. The
 * windows themselves are shrunk into place by the shell. */
export function Overview({ ws, onWorkspace, showApps, onSearching, onClose }: { ws: number; onWorkspace: (ws: number) => void; showApps: boolean; onSearching: (busy: boolean) => void; onClose: () => void }) {
  const os = useOs();
  const wins = useContext(RunningContext);
  const [query, setQuery] = useState("");
  const [at, setAt] = useState(0);
  const input = useRef<HTMLInputElement>(null);
  const hits = search(query);

  useEffect(() => {
    // Not on touch screens, where focus would bring up the keyboard.
    if (window.matchMedia("(hover: hover)").matches) input.current?.focus();
  }, []);

  const go = (app: AppId, arg?: string) => {
    onClose();
    os.open(app, arg);
  };
  const type = (value: string) => {
    setQuery(value);
    setAt(0);
    onSearching(!!value.trim());
  };

  return (
    <div className="over" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <label className="over__find">
        <Search size={17} />
        <input
          ref={input}
          type="text"
          placeholder="Type to search"
          aria-label="Search apps, projects and demos"
          role="combobox"
          aria-expanded={hits.length > 0}
          aria-controls="over-hits"
          aria-activedescendant={hits[at] ? `hit-${hits[at].key}` : undefined}
          autoComplete="off"
          spellCheck={false}
          value={query}
          onChange={(e) => type(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "ArrowDown" || e.key === "ArrowUp") {
              e.preventDefault();
              if (hits.length) setAt((at + (e.key === "ArrowDown" ? 1 : -1) + hits.length) % hits.length);
            } else if (e.key === "Enter" && hits[at]) go(hits[at].app, hits[at].arg);
            else if (e.key === "Escape" && query) {
              e.stopPropagation();
              type("");
            }
          }}
        />
      </label>
      {query.trim() ? (
        hits.length ? (
          <ul className="over__hits" id="over-hits" role="listbox" aria-label="Results">
            {hits.map((h, i) => (
              <li key={h.key} id={`hit-${h.key}`} role="option" aria-selected={i === at} onPointerMove={() => i !== at && setAt(i)} onClick={() => go(h.app, h.arg)}>
                <AppIcon id={h.app} size={36} />
                <b>{h.title}</b>
                <span>{h.note}</span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="over__none">Nothing matches “{query.trim()}”. Try a technology, like Python.</p>
        )
      ) : (
        <>
        {!showApps && (
          <div className="over__spaces" role="group" aria-label="Workspaces">
            {Array.from({ length: WORKSPACES }, (_, i) => (
              <button
                key={i}
                type="button"
                aria-label={`Workspace ${i + 1}`}
                aria-current={i === ws ? "true" : undefined}
                onClick={() => {
                  onClose();
                  onWorkspace(i);
                }}
              >
                {wins.filter((w) => w.ws === i && !w.min).map((w) => <AppIcon key={w.app} id={w.app} size={26} />)}
              </button>
            ))}
          </div>
        )}
        {showApps && (
          <ul className="over__apps">
            {appIds.map((id) => (
              <li key={id}>
                <button type="button" onClick={() => go(id)}>
                  <AppIcon id={id} size={88} />
                  <span>{apps[id].title}</span>
                </button>
              </li>
            ))}
          </ul>
        )}
        </>
      )}
    </div>
  );
}
