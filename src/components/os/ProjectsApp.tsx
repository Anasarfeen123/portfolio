"use client";

import { ArrowLeft, ArrowUpRight, Play, Trash2 } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { projectCategories, projects, type Project } from "@/data/portfolio";
import { useOs } from "./context";
import { AppIcon } from "./icons";

const title = (p: Project) => p.title.split(" – ")[0];

const FOLDERS: [string, Project[]][] = [
  ["All", projects],
  ["Featured", projects.filter((p) => p.featured)],
  ["Live demos", projects.filter((p) => p.demo)],
  ...projectCategories.map((c): [string, Project[]] => [c, projects.filter((p) => p.category === c)]),
];

/** A file manager: folders on the left, projects as files, one project open
 * at a time. The open project's id comes from the window, so it is in the URL. */
export function ProjectsApp({ id }: { id?: string }) {
  const { open } = useOs();
  const [filter, setFilter] = useState("All");
  const project = projects.find((p) => p.id === id);
  if (project) return <ProjectPage key={project.id} project={project} />;

  const shown = FOLDERS.find(([name]) => name === filter)![1];

  return (
    <div className="files">
      <nav className="files__side" aria-label="Project folders">
        {FOLDERS.map(([c, list]) => (
          <button key={c} type="button" aria-pressed={filter === c} onClick={() => setFilter(c)}>
            {c} <span>{list.length}</span>
          </button>
        ))}
      </nav>
      <ul className="files__grid">
        {shown.map((p) => (
            <li key={p.id}>
              <a
                href={`/work/${p.id}`}
                onClick={(e) => {
                  if (e.metaKey || e.ctrlKey || e.shiftKey) return;
                  e.preventDefault();
                  open("projects", p.id);
                }}
              >
                {p.image ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={p.image} alt="" loading="lazy" />
                ) : (
                  <span className="files__blank">
                    <AppIcon id="projects" size={84} />
                  </span>
                )}
                <b>
                  {title(p)}
                  {p.demo && <em>Live</em>}
                </b>
                <span>{p.signal}</span>
              </a>
            </li>
        ))}
      </ul>
    </div>
  );
}

function ProjectPage({ project: p }: { project: Project }) {
  const { open } = useOs();
  const next = projects[(projects.indexOf(p) + 1) % projects.length];
  const ref = useRef<HTMLElement>(null);

  // The window keeps its scroll position between projects; start at the top.
  useEffect(() => {
    ref.current?.parentElement?.scrollTo(0, 0);
  }, []);

  return (
    <article className="doc" ref={ref}>
      <div className="doc__nav">
        <button type="button" className="btn btn--quiet" onClick={() => open("projects", "")}>
          <ArrowLeft size={15} /> All projects
        </button>
        <button type="button" className="btn btn--quiet" onClick={() => open("projects", next.id)}>
          Next: {title(next)}
        </button>
      </div>
      <h2>{p.title}</h2>
      <p className="doc__lead">{p.signal}</p>
      <div className="doc__links">
        {p.demo && (
          <button type="button" className="btn btn--solid" onClick={() => open("browser", p.id)}>
            <Play size={14} /> Try it here
          </button>
        )}
        {p.demo && <Ext href={p.demo}>Open in a new tab</Ext>}
        {p.trashed ? (
          <button type="button" className="btn" onClick={() => open("trash")}>
            <Trash2 size={14} /> Source is in the Trash
          </button>
        ) : (
          <Ext href={p.github}>Source code</Ext>
        )}
        {p.links?.map((l) => (
          <Ext key={l.href} href={l.href}>
            {l.label}
          </Ext>
        ))}
      </div>
      {p.image && (
        // eslint-disable-next-line @next/next/no-img-element
        <img className="doc__shot" src={p.image} alt={`Screenshot of ${title(p)}`} />
      )}
      <h3>Why it exists</h3>
      <p>{p.problem}</p>
      <h3>How it works</h3>
      {p.architectureLayers?.length ? (
        <dl>
          {p.architectureLayers.map((l) => (
            <div key={l.label}>
              <dt>{l.label}</dt>
              <dd>{l.description}</dd>
            </div>
          ))}
        </dl>
      ) : (
        <ul>
          {p.architecture.map((a) => (
            <li key={a}>{a}</li>
          ))}
        </ul>
      )}
      <h3>How it turned out</h3>
      <p>{p.impact}</p>
      <h3>Built with</h3>
      <ul className="tags">
        {p.technologies.map((t) => (
          <li key={t}>{t}</li>
        ))}
      </ul>
    </article>
  );
}

export function Ext({ href, children, solid }: { href: string; children: React.ReactNode; solid?: boolean }) {
  return (
    <a className={solid ? "btn btn--solid" : "btn"} href={href} target="_blank" rel="noreferrer">
      {children} <ArrowUpRight size={14} />
    </a>
  );
}
