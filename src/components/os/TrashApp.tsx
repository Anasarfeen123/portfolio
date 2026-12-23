"use client";

import { projects } from "@/data/portfolio";
import { useOs } from "./context";
import { AppIcon } from "./icons";

/** Where the source of projects with private repositories "went". */
export function TrashApp() {
  const { open } = useOs();
  return (
    <div className="trash">
      <p>The source code for these isn&apos;t public. The projects are fine: open one to read about it.</p>
      <ul className="files__grid">
        {projects.filter((p) => p.trashed).map((p) => (
          <li key={p.id}>
            <a
              href={`/work/${p.id}`}
              onClick={(e) => {
                if (e.metaKey || e.ctrlKey || e.shiftKey) return;
                e.preventDefault();
                open("projects", p.id);
              }}
            >
              <span className="files__blank">
                <AppIcon id="folder" size={84} />
              </span>
              <b>{p.title.split(" – ")[0]} source</b>
            </a>
          </li>
        ))}
      </ul>
    </div>
  );
}
