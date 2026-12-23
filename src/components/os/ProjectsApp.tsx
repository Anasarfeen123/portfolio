"use client";

import { ArrowLeft, ArrowRight, ArrowUpRight, Brain, ChartColumn, Files, Folder, Gamepad2, House, Layers, LayoutGrid, List, Play, Search, SquareTerminal, Star, Trash2, X, type LucideIcon } from "lucide-react";
import { useState } from "react";
import { projectCategories, projects, type Project, type ProjectCategory } from "@/data/portfolio";
import { useOs } from "./context";
import { AppIcon } from "./icons";

const title = (p: Project) => p.title.split(" – ")[0];
const plain = (s: string) => s.normalize("NFD").replace(/\p{M}/gu, "").trim().toLowerCase();

const HOME = "Projects";
/** The symbol pressed into each category's folder. */
const EMBLEM: Record<ProjectCategory, LucideIcon> = {
  "AI & Machine Learning": Brain,
  "Full-Stack Platforms": Layers,
  "Systems & Tools": SquareTerminal,
  "Games & Simulations": Gamepad2,
  "Data Science": ChartColumn,
};
const LIBRARY: [string, LucideIcon, Project[]][] = [
  [HOME, House, projects.filter((p) => p.featured)],
  ["Featured", Star, projects.filter((p) => p.featured)],
  ["Live demos", Play, projects.filter((p) => p.demo)],
  ["All projects", Files, projects],
];
const inFolder = (name: string) => LIBRARY.find(([n]) => n === name)?.[2] ?? projects.filter((p) => p.category === name);

/** The icon of the file type a project is mostly written in. */
const FILE_TYPES: [string, string][] = [["Kotlin", "android"], ["Go", "go"], ["TypeScript", "typescript"], ["Python", "python"], ["React", "javascript"]];
const fileType = (p: Project) => FILE_TYPES.find(([tech]) => p.technologies.includes(tech))?.[1] ?? "script";

/** A place in the window's history: a folder's name, or "/" and a project id. */
type Place = string;
const idOf = (place: Place) => (place.startsWith("/") ? place.slice(1) : "");

/** A file manager after Ubuntu's Files. The open project's id comes from the
 * window, so it is in the URL. */
export function ProjectsApp({ id = "" }: { id?: string }) {
  const { open, menu } = useOs();
  const [{ trail, at }, setHistory] = useState({ trail: [id ? `/${id}` : HOME], at: 0 });
  const [seen, setSeen] = useState(id);
  const [query, setQuery] = useState<string | null>(null);
  const [list, setList] = useState(false);
  const [hint, setHint] = useState<Project | null>(null);

  const push = (to: Place) => {
    setHistory({ trail: [...trail.slice(0, at + 1), to], at: at + 1 });
    setQuery(null);
    setHint(null);
  };
  // Opened from elsewhere: search, the terminal, another window.
  if (id !== seen) {
    setSeen(id);
    if (id !== idOf(trail[at])) push(id ? `/${id}` : HOME);
  }

  const place = trail[at];
  const project = projects.find((p) => p.id === idOf(place));
  // A project sits in the folder it was opened from, or else its category.
  const from = trail.slice(0, at).findLast((p) => !p.startsWith("/"));
  const folder = project ? (from && from !== HOME ? from : project.category) : place.startsWith("/") ? HOME : place;

  const tell = (to: Place) => {
    setSeen(idOf(to));
    if (idOf(to) !== id) open("projects", idOf(to));
  };
  const go = (to: Place) => {
    if (to === place) return setQuery(null);
    push(to);
    tell(to);
  };
  const step = (by: 1 | -1) => {
    setHistory({ trail, at: at + by });
    setQuery(null);
    setHint(null);
    tell(trail[at + by]);
  };

  const q = plain(query ?? "");
  const files = q ? projects.filter((p) => plain(`${p.title} ${p.signal} ${p.category} ${p.technologies.join(" ")}`).includes(q)) : inFolder(folder);
  const folders = folder === HOME && !q ? projectCategories : [];
  const browsing = !project || !!q;
  const count = folders.length + files.length;

  const sideItem = (name: string, Icon: LucideIcon) => (
    <button key={name} type="button" aria-current={folder === name && !q ? "true" : undefined} onClick={() => go(name)}>
      <Icon size={16} /> {name}
    </button>
  );

  return (
    <div className="fm" data-page={!browsing || undefined}>
      <div className="fm__bar">
        <button type="button" aria-label="Back" disabled={at === 0} onClick={() => step(-1)}>
          <ArrowLeft size={17} />
        </button>
        <button type="button" aria-label="Forward" disabled={at === trail.length - 1} onClick={() => step(1)}>
          <ArrowRight size={17} />
        </button>
        {query === null ? (
          <nav className="fm__path" aria-label="Location">
            <button type="button" onClick={() => go(HOME)}>
              <House size={15} /> {HOME}
            </button>
            {folder !== HOME && (
              <button type="button" onClick={() => go(folder)}>
                {folder}
              </button>
            )}
            {project && <b>{title(project)}</b>}
          </nav>
        ) : (
          <input
            className="fm__path"
            type="text"
            autoFocus
            aria-label="Search projects"
            placeholder="Search by name or technology"
            autoComplete="off"
            spellCheck={false}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Escape") setQuery(null);
              if (e.key === "Enter" && q && files[0]) go(`/${files[0].id}`);
            }}
          />
        )}
        <button type="button" aria-label={query === null ? "Search" : "Close search"} aria-pressed={query !== null} onClick={() => setQuery(query === null ? "" : null)}>
          {query === null ? <Search size={16} /> : <X size={16} />}
        </button>
        {browsing && (
          <button type="button" aria-label={list ? "Show as icons" : "Show as a list"} title={list ? "Show as icons" : "Show as a list"} onClick={() => setList(!list)}>
            {list ? <LayoutGrid size={16} /> : <List size={17} />}
          </button>
        )}
      </div>
      <nav className="fm__side" aria-label="Folders">
        {LIBRARY.map(([name, Icon]) => sideItem(name, Icon))}
        <hr />
        {projectCategories.map((c) => sideItem(c, Folder))}
        <hr />
        <button type="button" onClick={() => open("trash")}>
          <Trash2 size={16} /> Trash
        </button>
      </nav>
      <div className="fm__main" key={q ? "search" : place}>
        {browsing ? (
          <>
            {list && (
              <div className="fm__cols" aria-hidden="true">
                <span>Name</span>
                <span>About</span>
                <span>Made with</span>
              </div>
            )}
            <ul className={list ? "fm__list" : "fm__grid"} onKeyDown={moveFocus} onPointerLeave={() => setHint(null)}>
              {folders.map((c) => (
                <li key={c}>
                  <button type="button" onClick={() => go(c)}>
                    <FolderIcon emblem={EMBLEM[c]} />
                    <b>{c}</b>
                    {list && <span>{inFolder(c).length} projects</span>}
                  </button>
                </li>
              ))}
              {files.map((p) => (
                <li key={p.id}>
                  <a
                    href={`/work/${p.id}`}
                    onContextMenu={(e) =>
                      menu(e, [
                        { label: "Open", run: () => go(`/${p.id}`) },
                        { label: "Run the live demo", run: () => open("browser", p.id), off: !p.demo },
                        null,
                        p.trashed
                          ? { label: "Find source in the Trash", run: () => open("trash") }
                          : { label: "Source code on GitHub", run: () => window.open(p.github, "_blank", "noopener") },
                      ])
                    }
                    onPointerEnter={() => setHint(p)}
                    onFocus={() => setHint(p)}
                    onClick={(e) => {
                      if (e.metaKey || e.ctrlKey || e.shiftKey) return;
                      e.preventDefault();
                      go(`/${p.id}`);
                    }}
                  >
                    <span className="fm__icon">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img data-shot={!!p.image || undefined} src={p.image ?? `/icons/files/${fileType(p)}.png`} alt="" loading="lazy" draggable={false} />
                      {p.demo && (
                        <i title="Has a live demo">
                          <Play size={11} fill="currentColor" />
                        </i>
                      )}
                    </span>
                    <b>{title(p)}</b>
                    {list && <span>{p.signal}</span>}
                    {list && <span>{p.technologies.slice(0, 3).join(", ")}</span>}
                  </a>
                </li>
              ))}
            </ul>
            {!count && <p className="fm__none">No project matches “{query?.trim()}”. Try a technology, like Python.</p>}
            <p className="fm__status">{hint && !list ? hint.signal : `${count} item${count === 1 ? "" : "s"}`}</p>
          </>
        ) : (
          <ProjectPage project={project!} go={go} siblings={inFolder(folder)} />
        )}
      </div>
    </div>
  );
}

/** Arrow keys move between icons, as in any file manager. */
function moveFocus(e: React.KeyboardEvent<HTMLUListElement>) {
  const items = [...e.currentTarget.querySelectorAll<HTMLElement>("li > *")];
  const i = items.indexOf(document.activeElement as HTMLElement);
  if (i < 0) return;
  const cols = items.filter((x) => x.getBoundingClientRect().top === items[0].getBoundingClientRect().top).length;
  const by = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -cols, ArrowDown: cols }[e.key];
  if (!by) return;
  e.preventDefault();
  items[i + by]?.focus();
}

export function FolderIcon({ emblem: Emblem }: { emblem?: LucideIcon }) {
  return (
    <span className="fm__icon">
      <AppIcon id="folder" size={96} />
      {Emblem && <Emblem className="fm__emblem" />}
    </span>
  );
}

function ProjectPage({ project: p, siblings, go }: { project: Project; siblings: Project[]; go: (to: Place) => void }) {
  const { open } = useOs();
  const next = siblings[(siblings.indexOf(p) + 1) % siblings.length];

  return (
    <article className="doc">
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
      {next !== p && (
        <button type="button" className="btn fm__next" onClick={() => go(`/${next.id}`)}>
          Next: {title(next)} <ArrowRight size={14} />
        </button>
      )}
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
