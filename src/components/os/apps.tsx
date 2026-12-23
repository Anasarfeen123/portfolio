"use client";

import { ChevronLeft, ChevronRight, Copy, Download, Grid2x2, Send } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { demos } from "@/data/demos";
import { photos } from "@/data/media";
import { experience, journey, profile, projects, skillClusters } from "@/data/portfolio";
import { useGitHubActivity } from "@/hooks/useGitHubActivity";
import { BrowserApp } from "./BrowserApp";
import { CalculatorApp } from "./CalculatorApp";
import { useOs, type AppId } from "./context";
import { Ext, ProjectsApp } from "./ProjectsApp";
import { EditorApp } from "./EditorApp";
import { MonitorApp } from "./MonitorApp";
import { SettingsApp } from "./SettingsApp";
import { TrashApp } from "./TrashApp";
import { Terminal } from "./Terminal";

export type AppDef = {
  title: string;
  /** Default window size. */
  size: [number, number];
  /** The page that opens with this app already running. */
  path?: string;
  View: React.ComponentType<{ arg?: string }>;
};

/* ---------- me ---------- */

function About() {
  const { open } = useOs();
  return (
    <article className="doc">
      <div className="badge">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={profile.avatar} alt={profile.name} width={148} height={148} />
        <div>
          <h2>{profile.name}</h2>
          <p>{profile.role}</p>
          <p>{profile.education}</p>
          <p>{profile.location}</p>
        </div>
      </div>
      <p>{profile.bio}</p>
      <div className="doc__links">
        <button type="button" className="btn btn--solid" onClick={() => open("projects")}>See my projects</button>
        <button type="button" className="btn" onClick={() => open("resume")}>Read my résumé</button>
        <button type="button" className="btn" onClick={() => open("contact")}>Get in touch</button>
      </div>
      <h3>What I work with</h3>
      <dl>
        {skillClusters.map((c) => (
          <div key={c.label}>
            <dt>{c.label}</dt>
            <dd>
              <ul className="tags">
                {c.modules.map((m) => (
                  <li key={m}>{m}</li>
                ))}
              </ul>
            </dd>
          </div>
        ))}
      </dl>
      <h3>How I got here</h3>
      <ol className="route">
        {journey.map((j) => (
          <li key={j.label}>
            <span>{j.year}</span>
            <b>{j.label}</b>
            <p>{j.detail}</p>
          </li>
        ))}
      </ol>
    </article>
  );
}

/** Roles gathered under the club they belong to, in the order they appear. */
const clubs = [...new Set(experience.map((e) => e.org))].map((org) => ({ org, roles: experience.filter((e) => e.org === org) }));

function Experience() {
  return (
    <article className="doc">
      {clubs.map(({ org, roles }) => (
        <section key={org}>
          <h2>{org}</h2>
          <ol className="route">
            {roles.map((e) => (
              <li key={e.id}>
                <span>{e.time}</span>
                <b>{e.role}</b>
                {e.notes.map((n) => (
                  <p key={n}>{n}</p>
                ))}
              </li>
            ))}
          </ol>
        </section>
      ))}
      <section>
        <h2>Education</h2>
        <p>{profile.education}</p>
      </section>
    </article>
  );
}

function Resume() {
  return (
    <div className="pdf">
      <div className="pdf__bar">
        <b>Anas_Arfeen_Resume.pdf</b>
        <a className="btn" href={profile.resume} download="Anas_Arfeen_Resume.pdf">
          <Download size={14} /> Download
        </a>
        <Ext href={profile.resume}>Open in a tab</Ext>
      </div>
      <iframe src={`${profile.resume}#toolbar=0`} title={`${profile.name}, résumé`} />
    </div>
  );
}

function Photos({ arg }: { arg?: string }) {
  const { open } = useOs();
  const i = arg ? Number(arg) : NaN;
  const photo = photos[i];
  if (photo) {
    const go = (d: number) => open("photos", String((i + d + photos.length) % photos.length));
    return (
      <figure
        className="viewer"
        tabIndex={-1}
        ref={(el) => {
          if (el && !el.contains(document.activeElement)) el.focus({ preventScroll: true });
        }}
        onKeyDown={(e) => {
          if (e.key === "ArrowLeft") go(-1);
          if (e.key === "ArrowRight") go(1);
          if (e.key === "Escape") open("photos", "");
        }}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img key={photo.src} src={photo.src} alt={photo.alt} />
        <button type="button" aria-label="Previous photo" onClick={() => go(-1)}>
          <ChevronLeft size={22} />
        </button>
        <button type="button" aria-label="Next photo" onClick={() => go(1)}>
          <ChevronRight size={22} />
        </button>
        <figcaption>
          <button type="button" aria-label="All photos" title="All photos" onClick={() => open("photos", "")}>
            <Grid2x2 size={17} />
          </button>
          <span>{photo.caption}</span>
          <span>
            {i + 1} of {photos.length}
          </span>
        </figcaption>
      </figure>
    );
  }
  return (
    <ul className="photos">
      {photos.map((p, n) => (
        <li key={p.src}>
          <button type="button" onClick={() => open("photos", String(n))}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={p.src} alt={p.alt} loading="lazy" />
            <span>{p.caption}</span>
          </button>
        </li>
      ))}
    </ul>
  );
}

function Contact() {
  const { notify } = useOs();
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");
  const [copied, setCopied] = useState(false);
  const [status, setStatus] = useState<"idle" | "sending" | "sent" | "error">("idle");

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (status === "sending") return;
    setStatus("sending");
    try {
      const res = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, message }),
      });
      if (!res.ok) throw new Error();
      setStatus("sent");
      notify("contact", "Message sent", "I'll reply to the address you gave.");
      setEmail("");
      setMessage("");
    } catch {
      setStatus("error");
    }
  };

  return (
    <form className="mail" onSubmit={submit}>
      <div className="mail__bar">
        <button type="submit" className="btn btn--solid" disabled={status === "sending"}>
          <Send size={14} /> {status === "sending" ? "Sending" : "Send"}
        </button>
        <span role="status">
          {status === "sent" && "Sent. I'll reply to the address you gave."}
          {status === "error" && (
            <>
              That didn&apos;t send. Please write to <a href={`mailto:${profile.email}`}>{profile.email}</a> instead.
            </>
          )}
        </span>
      </div>
      <div className="mail__line">
        <span>To</span>
        <a href={`mailto:${profile.email}`}>
          {profile.name} &lt;{profile.email}&gt;
        </a>
        <button
          type="button"
          className="btn btn--quiet"
          onClick={() =>
            navigator.clipboard.writeText(profile.email).then(
              () => {
                setCopied(true);
                window.setTimeout(() => setCopied(false), 2000);
              },
              () => {},
            )
          }
        >
          <Copy size={14} /> {copied ? "Copied" : "Copy"}
        </button>
      </div>
      <label className="mail__line">
        <span>From</span>
        <input type="email" required autoComplete="email" placeholder="Your email address" value={email} onChange={(e) => setEmail(e.target.value)} />
      </label>
      <textarea required maxLength={5000} aria-label="Message" placeholder="Write your message" value={message} onChange={(e) => setMessage(e.target.value)} />
      <div className="mail__foot">
        Or find me on
        <a href={profile.github} target="_blank" rel="noreferrer">GitHub</a>
        <a href={profile.linkedin} target="_blank" rel="noreferrer">LinkedIn</a>
      </div>
    </form>
  );
}

/* ---------- assistant ---------- */

type Message = { role: "user" | "assistant"; content: string };
const QUESTIONS = ["What's his strongest project?", "What does poke-ai actually do?", "How do I get in touch with him?"];

function Assistant() {
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const listRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    listRef.current?.scrollTo({ top: listRef.current.scrollHeight });
  }, [messages, busy, error]);

  const request = async (history: Message[]) => {
    setError(null);
    setBusy(true);
    try {
      const res = await fetch("/api/ai-chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messages: history }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok && typeof data.reply === "string") setMessages([...history, { role: "assistant", content: data.reply }]);
      else setError(typeof data.error === "string" ? data.error : "The assistant couldn't answer just now.");
    } catch {
      setError("Couldn't reach the assistant. Check your connection.");
    } finally {
      setBusy(false);
    }
  };

  const ask = (text: string) => {
    const content = text.trim();
    if (!content || busy) return;
    const history: Message[] = [...messages, { role: "user", content }];
    setMessages(history);
    setInput("");
    void request(history);
  };

  return (
    <div className="chat">
      <div className="chat__list" ref={listRef} aria-live="polite">
        {messages.length === 0 && (
          <>
            <p>Ask about Anas. Answers come from an AI model that has been given the project and experience data on this site.</p>
            {QUESTIONS.map((q) => (
              <button key={q} type="button" className="btn" onClick={() => ask(q)}>
                {q}
              </button>
            ))}
          </>
        )}
        {messages.map((m, i) => (
          <p key={i} className={`chat__msg chat__msg--${m.role}`}>
            {m.content}
          </p>
        ))}
        {busy && <p className="chat__msg chat__msg--assistant">Thinking . . .</p>}
        {error && (
          <p role="alert" className="chat__error">
            {error}{" "}
            <button type="button" className="btn" onClick={() => void request(messages)}>
              Try again
            </button>
          </p>
        )}
      </div>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          ask(input);
        }}
      >
        <input value={input} onChange={(e) => setInput(e.target.value)} aria-label="Your question" placeholder="Your question" maxLength={1000} />
        <button type="submit" className="btn btn--solid" disabled={busy || !input.trim()} aria-label="Send">
          <Send size={16} />
        </button>
      </form>
    </div>
  );
}

/* ---------- play ---------- */

/** Cabinet screens, one character per pixel. */
const PIXELS: Record<string, string> = { g: "#5fdc80", G: "#b6f5c4", r: "#ff7043", y: "#ffd766", w: "#fff6e6", b: "#5fa9a6" };
const GAMES: [id: string, name: string, hint: string, screen: string[]][] = [
  ["snake", "Snake", "Arrow keys or WASD", ["............", "..ggggg.....", "..g...g...r.", "..g...ggG...", "..gg........", "............"]],
  ["pong", "Pong", "You against a wall", ["...........b", "...........b", "w.....y....b", "w..........b", "w..........b", "...........b"]],
  ["invaders", "Invaders", "Move, then space to shoot", ["..b.b..b.b..", "..bbb..bbb..", "..b.b..b.b..", ".....y......", "............", ".....r......"]],
  ["guess", "Guess", "A number from 1 to 100", ["....yyyy....", ".......y....", ".....yyy....", ".....y......", "............", ".....y......"]],
];
const ARCADE = demos.filter((d) => ["snake_ai", "tetris", "breakout", "convoy_gol", "wikirace", "solar_sandbox", "poke_ai", "os_plays"].includes(d.id));

function Games() {
  const { open } = useOs();
  return (
    <div className="doc">
      <h2>In the terminal</h2>
      <ul className="games">
        {GAMES.map(([id, name, hint, screen]) => (
          <li key={id}>
            <button type="button" onClick={() => open("terminal", id)}>
              <svg viewBox="0 0 12 6" shapeRendering="crispEdges" aria-hidden="true">
                {screen.flatMap((row, y) => [...row].map((c, x) => PIXELS[c] && <rect key={`${x} ${y}`} x={x} y={y} width="1" height="1" fill={PIXELS[c]} />))}
              </svg>
              <b>{name}</b>
              <span>{hint}</span>
            </button>
          </li>
        ))}
      </ul>
      <h2>In the browser</h2>
      <ul className="games games--web">
        {ARCADE.map((d) => (
          <li key={d.id}>
            <button type="button" onClick={() => open("browser", d.id)}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={d.image} alt="" loading="lazy" />
              <b>{d.title}</b>
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}

/* ---------- system ---------- */

const relative = new Intl.RelativeTimeFormat("en", { numeric: "auto" });
/** Only used on data fetched in the browser, so "now" is the visitor's. */
function ago(date: string) {
  const hours = Math.round((Date.parse(date) - Date.now()) / 3_600_000);
  return hours > -24 ? relative.format(hours, "hour") : relative.format(Math.round(hours / 24), "day");
}

type Day = { date: string; contributionCount: number };
type Calendar = { totalContributions: number; weeks: { contributionDays: Day[] }[] };

function GitHubActivity() {
  const [cal, setCal] = useState<Calendar | null>(null);
  const { items, loading } = useGitHubActivity(profile.handle, 10);

  useEffect(() => {
    let alive = true;
    fetch("/api/github-contributions")
      .then((r) => (r.ok ? r.json() : null))
      .then((d: Calendar | null) => alive && setCal(d))
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, []);

  return (
    <article className="doc">
      {cal && (
        <>
          <h2>{cal.totalContributions.toLocaleString("en")} contributions in the last year</h2>
          <div className="heat" role="img" aria-label={`${cal.totalContributions} GitHub contributions in the last year`}>
            {cal.weeks.map((w, i) => (
              <div key={i}>
                {w.contributionDays.map((d) => (
                  <span key={d.date} data-level={[1, 3, 6, 10].filter((n) => d.contributionCount >= n).length} title={`${d.contributionCount} on ${d.date}`} />
                ))}
              </div>
            ))}
          </div>
        </>
      )}
      <h2>Lately on GitHub</h2>
      {loading && <p>Asking GitHub . . .</p>}
      {!loading && items.length === 0 && (
        <p>
          Nothing came back. <a href={profile.github} target="_blank" rel="noreferrer">See the profile on GitHub</a>.
        </p>
      )}
      <ol className="feed">
        {items.map((a) => (
          <li key={a.id}>
            <a href={a.url} target="_blank" rel="noreferrer">{a.repo.split("/")[1]}</a>
            <span>{a.message}</span>
            <time dateTime={a.date}>{ago(a.date)}</time>
          </li>
        ))}
      </ol>
    </article>
  );
}

function AboutSite() {
  const { info, open } = useOs();
  return (
    <article className="doc">
      <h2>About this site</h2>
      <p>
        It boots, it has a console and it has a desktop, because I spend a lot of my time in a terminal. All{" "}
        {projects.length} projects are in here, along with everything else a normal portfolio would have.
      </p>
      <h3>The rover</h3>
      <p>
        The face on the wallpaper is a nod to my{" "}
        <button type="button" className="link" onClick={() => open("projects", "rover")}>warehouse rover</button>, which learned to get around with
        reinforcement learning. Pick the Warehouse background in{" "}
        <button type="button" className="link" onClick={() => open("settings")}>Settings</button> to see it at work: it plans its route with a breadth-first search, and the lidar is
        ray-cast live. Left alone it carries boxes from the shelves to the loading bay. Click any bit of floor to send it there instead.
      </p>
      <h3>Credits</h3>
      <ul>
        <li>The boot-to-desktop idea comes from <a href="https://fahru.me" target="_blank" rel="noreferrer">fahru.me</a>, and the desktop is modelled on Ubuntu. It isn&apos;t made or endorsed by Canonical.</li>
        <li>Built with Next.js, React and TypeScript.</li>
        <li>Set in Ubuntu Sans. The app icons are from <a href="https://github.com/ubuntu/yaru" target="_blank" rel="noreferrer">Yaru</a>, Ubuntu&apos;s icon theme (<a href="https://creativecommons.org/licenses/by-sa/4.0/" target="_blank" rel="noreferrer">CC BY-SA 4.0</a>). The small button icons are Lucide.</li>
      </ul>
      <p>
        <Ext href="https://github.com/Anasarfeen123/portfolio">Source code</Ext>
      </p>
      {info.log.length > 0 && (
        <>
          <h3>Recent changes</h3>
          <dl>
            {info.log.map((c) => (
              <div key={c.hash}>
                <dt>{c.date}</dt>
                <dd>{c.subject}</dd>
              </div>
            ))}
          </dl>
        </>
      )}
    </article>
  );
}

function NotFound() {
  const { close, open } = useOs();
  return (
    <div className="doc">
      <h2>That page doesn&apos;t exist</h2>
      <p>The link may be old or mistyped. Everything that does exist is on the desktop behind this window.</p>
      <div className="doc__links">
        <button type="button" className="btn btn--solid" onClick={() => { close("error"); open("projects"); }}>
          See the projects
        </button>
        <button type="button" className="btn" onClick={() => close("error")}>
          Close
        </button>
      </div>
    </div>
  );
}

/* ---------- registry, in desktop order ---------- */

export const apps: Record<AppId, AppDef> = {
  projects: { title: "Projects", size: [1040, 680], path: "/work", View: ({ arg }) => <ProjectsApp id={arg} /> },
  browser: { title: "Browser", size: [1120, 720], path: "/demos", View: ({ arg }) => <BrowserApp id={arg} /> },
  about: { title: "About Me", size: [720, 620], View: About },
  experience: { title: "Experience", size: [720, 620], View: Experience },
  resume: { title: "Résumé", size: [800, 680], View: Resume },
  photos: { title: "Photos", size: [860, 620], View: Photos },
  contact: { title: "Contact", size: [680, 500], View: Contact },
  terminal: { title: "Terminal", size: [780, 500], View: ({ arg }) => <Terminal key={arg ?? ""} start={arg} /> },
  assistant: { title: "Ask AI", size: [520, 580], View: Assistant },
  games: { title: "Games", size: [760, 640], View: Games },
  activity: { title: "GitHub Activity", size: [860, 520], View: GitHubActivity },
  editor: { title: "Text Editor", size: [720, 520], View: EditorApp },
  calculator: { title: "Calculator", size: [360, 560], View: CalculatorApp },
  monitor: { title: "System Monitor", size: [680, 560], View: MonitorApp },
  settings: { title: "Settings", size: [800, 540], View: SettingsApp },
  trash: { title: "Trash", size: [660, 380], View: TrashApp },
  site: { title: "About Site", size: [700, 620], path: "/changelog", View: AboutSite },
  error: { title: "404", size: [500, 270], View: NotFound },
};

export const appIds = (Object.keys(apps) as AppId[]).filter((id) => id !== "error");
