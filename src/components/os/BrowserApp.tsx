"use client";

import { ArrowLeft, ArrowRight, ExternalLink, Globe, House, Plus, RotateCw, X } from "lucide-react";
import { useRef, useState } from "react";
import { canEmbed, demos, findDemo, mayBeAsleep, type Demo } from "@/data/demos";
import { useOs } from "./context";
import { Ext } from "./ProjectsApp";

/** A place a tab can be: "" for the start page, a demo's id, or an address. */
type Place = string;
type Tab = { key: number; trail: Place[]; at: number; reloads: number };

const HOME: Place = "";
const placeOf = (t: Tab) => t.trail[t.at];
const isUrl = (p: Place) => /^https?:/.test(p);
/** What the desktop needs to know: which demo is in front, for the URL. */
const argOf = (p: Place) => (isUrl(p) ? HOME : p);

/** Popular sites that refuse to be shown inside another page. Others may too;
 * a page can't find that out, hence the note under every outside site. */
const REFUSES = /(^|\.)(google\.[a-z.]+|youtube\.com|github\.com|gitlab\.com|linkedin\.com|x\.com|twitter\.com|facebook\.com|instagram\.com|reddit\.com|whatsapp\.com|netflix\.com|amazon\.[a-z.]+|stackoverflow\.com|openai\.com|chatgpt\.com|claude\.ai|duckduckgo\.com|npmjs\.com|medium\.com|vercel\.com|leetcode\.com|huggingface\.co|spotify\.com|discord\.com)$/;

const plain = (s: string) => s.normalize("NFD").replace(/\p{M}/gu, "").trim().toLowerCase();

/** Turn whatever was typed into somewhere to go, like any address bar. */
function resolve(text: string): Place {
  const q = text.trim();
  if (!q) return HOME;
  const demo = demos.find((d) => plain(d.title) === plain(q) || d.id === plain(q) || d.url === q);
  if (demo) return demo.id;
  const looksLikeUrl = /^https?:\/\//i.test(q) || /^[^\s/]+\.[a-z]{2,}(\/\S*)?$/i.test(q);
  if (looksLikeUrl) {
    try {
      const url = new URL(/^https?:/i.test(q) ? q : `https://${q}`);
      // A page on https can't show one on http.
      url.protocol = "https:";
      const video = /(^|\.)youtube\.com$/.test(url.hostname) ? url.searchParams.get("v") : url.hostname === "youtu.be" ? url.pathname.slice(1) : null;
      return video ? `https://www.youtube-nocookie.com/embed/${encodeURIComponent(video)}` : url.href;
    } catch {
      // Not an address after all: search for it.
    }
  }
  return `https://www.bing.com/search?q=${encodeURIComponent(q)}`;
}

const urlOf = (p: Place) => findDemo(p)?.url ?? p;
function titleOf(p: Place) {
  if (p === HOME) return "New Tab";
  const demo = findDemo(p);
  if (demo) return demo.title;
  const url = new URL(p);
  return url.searchParams.get("q") ?? url.hostname.replace(/^www\./, "");
}

export function BrowserApp({ id = HOME }: { id?: string }) {
  const { open } = useOs();
  const [tabs, setTabs] = useState<Tab[]>([{ key: 0, trail: [id], at: 0, reloads: 0 }]);
  const [front, setFront] = useState(0);
  const [draft, setDraft] = useState<string | null>(null);
  const nextKey = useRef(1);
  const tab = tabs.find((t) => t.key === front) ?? tabs[0];
  const place = placeOf(tab);

  // Opened from elsewhere (a project page, the terminal, search): use this tab
  // if it's still on the start page, or a new one if it isn't.
  const [seen, setSeen] = useState(id);
  if (id !== seen) {
    setSeen(id);
    if (id !== argOf(place)) {
      setDraft(null);
      if (place === HOME) setTabs(tabs.map((t) => (t === tab ? { ...t, trail: [...t.trail.slice(0, t.at + 1), id], at: t.at + 1 } : t)));
      else {
        const key = Math.max(...tabs.map((t) => t.key)) + 1;
        setTabs([...tabs, { key, trail: [id], at: 0, reloads: 0 }]);
        setFront(key);
      }
    }
  }

  /** Every change made in here also tells the desktop what is in front. */
  const show = (list: Tab[], key: number) => {
    const now = argOf(placeOf(list.find((t) => t.key === key)!));
    setTabs(list);
    setFront(key);
    setDraft(null);
    setSeen(now);
    if (now !== id) open("browser", now);
  };
  const change = (patch: (t: Tab) => Partial<Tab>) => show(tabs.map((t) => (t === tab ? { ...t, ...patch(t) } : t)), tab.key);
  const go = (to: Place) => to !== place && change((t) => ({ trail: [...t.trail.slice(0, t.at + 1), to], at: t.at + 1 }));
  const newTab = () => {
    const key = Math.max(nextKey.current, ...tabs.map((t) => t.key + 1));
    nextKey.current = key + 1;
    show([...tabs, { key, trail: [HOME], at: 0, reloads: 0 }], key);
  };
  const closeTab = (t: Tab) => {
    const rest = tabs.filter((x) => x !== t);
    if (!rest.length) return show([{ key: t.key + 1, trail: [HOME], at: 0, reloads: 0 }], t.key + 1);
    show(rest, t === tab ? rest[Math.max(0, tabs.indexOf(t) - 1)].key : tab.key);
  };

  return (
    <div className="web">
      <div className="web__tabs">
        {tabs.map((t) => (
          <div key={t.key} data-front={t === tab || undefined}>
            <button type="button" aria-pressed={t === tab} onClick={() => show(tabs, t.key)}>
              <Globe size={14} /> <span>{titleOf(placeOf(t))}</span>
            </button>
            <button type="button" aria-label={`Close tab ${titleOf(placeOf(t))}`} onClick={() => closeTab(t)}>
              <X size={13} />
            </button>
          </div>
        ))}
        <button type="button" className="web__new" aria-label="New tab" onClick={newTab}>
          <Plus size={16} />
        </button>
      </div>
      <div className="web__bar">
        <button type="button" aria-label="Back" disabled={tab.at === 0} onClick={() => change((t) => ({ at: t.at - 1 }))}>
          <ArrowLeft size={17} />
        </button>
        <button type="button" aria-label="Forward" disabled={tab.at === tab.trail.length - 1} onClick={() => change((t) => ({ at: t.at + 1 }))}>
          <ArrowRight size={17} />
        </button>
        <button type="button" aria-label="Reload" disabled={place === HOME} onClick={() => change((t) => ({ reloads: t.reloads + 1 }))}>
          <RotateCw size={15} />
        </button>
        <button type="button" aria-label="Start page" onClick={() => go(HOME)}>
          <House size={16} />
        </button>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            go(resolve(draft ?? urlOf(place)));
          }}
        >
          <input
            type="text"
            aria-label="Address"
            placeholder="Search the web or enter an address"
            spellCheck={false}
            autoCapitalize="none"
            autoComplete="off"
            value={draft ?? urlOf(place)}
            onFocus={(e) => e.target.select()}
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={(e) => e.key === "Escape" && setDraft(null)}
          />
        </form>
        {place !== HOME && (
          <a href={urlOf(place)} target="_blank" rel="noreferrer" aria-label={`Open ${titleOf(place)} in a real tab`} title="Open in a real tab">
            <ExternalLink size={16} />
          </a>
        )}
      </div>
      {/* Every tab stays loaded, so a game keeps its score while you look elsewhere. */}
      {tabs.map((t) => (
        <div key={t.key} className="web__view" hidden={t !== tab}>
          <View key={`${placeOf(t)} ${t.reloads}`} place={placeOf(t)} go={go} />
        </div>
      ))}
    </div>
  );
}

function View({ place, go }: { place: Place; go: (to: Place) => void }) {
  if (place === HOME) return <Start go={go} />;
  const demo = findDemo(place);
  if (demo) return canEmbed(demo) ? <Page url={demo.url} title={demo.title} demo={demo} /> : <Card url={demo.url} title={demo.title} demo={demo} />;
  if (!isUrl(place)) return <Start go={go} />;
  return REFUSES.test(new URL(place).hostname) ? <Card url={place} title={titleOf(place)} /> : <Page url={place} title={titleOf(place)} />;
}

function Start({ go }: { go: (to: Place) => void }) {
  return (
    <div className="web__home">
      <h2>My projects, running live</h2>
      <ul className="files__grid">
        {demos.map((d) => (
          <li key={d.id}>
            <a
              href={`/demos/${d.id}`}
              onClick={(e) => {
                if (e.metaKey || e.ctrlKey || e.shiftKey) return;
                e.preventDefault();
                go(d.id);
              }}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              {d.image && <img src={d.image} alt="" loading="lazy" />}
              <b>{d.title}</b>
              <span>{d.blurb}</span>
            </a>
          </li>
        ))}
      </ul>
    </div>
  );
}

function About({ demo }: { demo: Demo }) {
  const { open } = useOs();
  return demo.project ? (
    <button type="button" className="btn" onClick={() => open("projects", demo.id)}>
      How it was made
    </button>
  ) : (
    <Ext href={demo.github}>Source code</Ext>
  );
}

/** For sites that won't load in here. */
function Card({ url, title, demo }: { url: string; title: string; demo?: Demo }) {
  return (
    <div className="web__card">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      {demo?.image && <img src={demo.image} alt={`Screenshot of ${title}`} />}
      <h2>{title}</h2>
      {demo && <p>{demo.blurb}</p>}
      <p>
        This site doesn&apos;t allow other pages to show it, so it needs a real tab.
        {demo && mayBeAsleep(demo) && " It may take up to a minute to wake up."}
      </p>
      <div>
        <a className="btn btn--solid" href={url} target="_blank" rel="noreferrer">
          Open {title} <ExternalLink size={14} />
        </a>
        {demo && <About demo={demo} />}
      </div>
    </div>
  );
}

function Page({ url, title, demo }: { url: string; title: string; demo?: Demo }) {
  const [loaded, setLoaded] = useState(false);
  return (
    <>
      <div className="web__page">
        {!loaded && (
          <p role="status">
            Loading {title}…{demo && mayBeAsleep(demo) && " It may take up to a minute to wake up."}
          </p>
        )}
        <iframe
          src={url}
          title={title}
          // Outside sites get no camera, and can't take over this page.
          allow={demo ? "camera; autoplay; fullscreen; gamepad; clipboard-write" : "fullscreen"}
          sandbox={demo ? undefined : "allow-scripts allow-same-origin allow-forms allow-popups allow-popups-to-escape-sandbox"}
          referrerPolicy={demo ? undefined : "strict-origin-when-cross-origin"}
          onLoad={() => setLoaded(true)}
        />
      </div>
      <div className="web__foot">
        <span>{demo ? demo.blurb : "Blank or refused? Some sites only work in a real tab."}</span>
        {demo ? <About demo={demo} /> : <Ext href={url}>Open in a tab</Ext>}
      </div>
    </>
  );
}
