"use client";

import { useEffect, useRef, useState } from "react";
import { media } from "@/data/media";
import { demos, findDemo } from "@/data/demos";
import { experience, profile, projects, skillClusters } from "@/data/portfolio";
import { imageToAscii } from "@/lib/ascii";
import { useOs } from "./context";
import { GuessGame, InvadersGame, PongGame, SnakeGame } from "./games";

type Kind = "in" | "out" | "err" | "note" | "art";
type Entry = { kind: Kind; text: string };

const GAMES = { snake: SnakeGame, pong: PongGame, invaders: InvadersGame, guess: GuessGame };
type Game = keyof typeof GAMES;

const NAME = String.raw`
    _                         _          __
   / \   _ __   __ _ ___     / \   _ __ / _| ___  ___ _ __
  / _ \ | '_ \ / _' / __|   / _ \ | '__| |_ / _ \/ _ \ '_ \
 / ___ \| | | | (_| \__ \  / ___ \| |  |  _|  __/  __/ | | |
/_/   \_\_| |_|\__,_|___/ /_/   \_\_|  |_|  \___|\___|_| |_|
`.slice(1);

const GREETING = [
  "Hello, my name is Anas.",
  "I build things that make their own decisions,",
  "and this is my personal site.",
];

const FILES: Record<string, () => string> = {
  "bio.txt": () => profile.bio,
  "skills.txt": () => skillClusters.map((c) => `${c.label}\n  ${c.modules.join(", ")}`).join("\n"),
  "contact.txt": () => `Email     ${profile.email}\nGitHub    ${profile.github}\nLinkedIn  ${profile.linkedin}`,
  "education.txt": () => profile.education,
};

const HELP: [string, string][] = [
  ["startx", "start the desktop"],
  ["projects", "list every project"],
  ["demo <id>", "run a live demo, e.g. demo tetris"],
  ["open <id>", "open a project, e.g. open rover"],
  ["about", "who I am"],
  ["experience", "clubs and roles"],
  ["contact", "where to reach me"],
  ["resume", "open my résumé"],
  ["ls, cat <file>", "look around"],
  ["neofetch", "about this machine"],
  ["portrait", "me, in characters"],
  ["stats", "live GitHub numbers"],
  ["snake, pong, invaders, guess", "games"],
  ["clear, history, echo, date", "the usual"],
  ["reboot, shutdown", "also the usual"],
];

const COMMANDS = [
  "startx", "projects", "demo", "open", "about", "experience", "contact", "resume", "ls", "cat", "neofetch", "portrait",
  "stats", "snake", "pong", "invaders", "guess", "clear", "history", "echo", "date", "reboot", "shutdown", "help",
  "whoami", "sudo", "exit",
];

const pad = (rows: [string, string][]) => {
  const w = Math.max(...rows.map(([a]) => a.length)) + 3;
  return rows.map(([a, b]) => a.padEnd(w) + b).join("\n");
};

function neofetch(build: string | null) {
  const up = Math.floor(performance.now() / 1000);
  const mark = ["  .-------.  ", "  | O   O |  ", "  |   v   |  ", "[]|_______|[]", "[]         []"];
  const facts = [
    "guest@anasarfeen.dev",
    "--------------------",
    `OS        A website dressed as Linux`,
    `Kernel    Next.js${build ? `, build ${build}` : ""}`,
    `Uptime    ${Math.floor(up / 60)}m ${up % 60}s (this tab)`,
    `Packages  ${projects.length} (projects)`,
    `Screen    ${window.innerWidth}x${window.innerHeight}`,
    `CPU       yours, ${navigator.hardwareConcurrency ?? "?"} threads`,
    `Pet       one warehouse rover`,
  ];
  return facts.map((f, i) => `${mark[i - 1] ?? " ".repeat(13)}   ${f}`).join("\n");
}

/**
 * One shell, two homes: the full-screen console after boot (`tty`), which
 * types a greeting first, and the Terminal window on the desktop. Pressing
 * Enter on an empty line in the console starts the desktop.
 */
export function Terminal({ tty = false, start }: { tty?: boolean; start?: string }) {
  const os = useOs();
  const [entries, setEntries] = useState<Entry[]>(
    tty ? [] : [{ kind: "note", text: "Type 'help' and press ENTER to see the commands." }],
  );
  const [input, setInput] = useState("");
  const [past, setPast] = useState<string[]>([]);
  const [cursor, setCursor] = useState(0); // steps back through `past`
  const [game, setGame] = useState<Game | null>(start && start in GAMES ? (start as Game) : null);
  const [typed, setTyped] = useState(tty ? 0 : Infinity);
  const inputRef = useRef<HTMLInputElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const greeting = GREETING.join("\n");
  const ready = typed >= greeting.length;

  useEffect(() => {
    if (ready) return;
    const id = window.setTimeout(() => setTyped((n) => n + 1), greeting[typed - 1] === "\n" ? 260 : 28);
    return () => window.clearTimeout(id);
  }, [ready, typed, greeting]);

  // Enter or a tap during the greeting finishes it instead of being lost.
  useEffect(() => {
    if (ready) return;
    const skip = (e: Event) => {
      if (e instanceof KeyboardEvent && !["Enter", " ", "Escape"].includes(e.key)) return;
      e.preventDefault();
      setTyped(Infinity);
    };
    window.addEventListener("keydown", skip);
    window.addEventListener("click", skip);
    return () => {
      window.removeEventListener("keydown", skip);
      window.removeEventListener("click", skip);
    };
  }, [ready]);

  useEffect(() => {
    if (ready && !game) inputRef.current?.focus({ preventScroll: true });
  }, [ready, game]);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight });
  }, [entries, game, ready]);

  const print = (text: string, kind: Kind = "out") => setEntries((e) => [...e, { kind, text }]);
  /** From the console, opening an app also brings the desktop up. */
  const launch: typeof os.open = (app, arg) => {
    if (tty) os.startDesktop();
    os.open(app, arg);
  };

  const run = async (raw: string) => {
    const line = raw.trim();
    setInput("");
    setCursor(0);
    if (!line) {
      if (tty) os.startDesktop();
      else print("", "in");
      return;
    }
    print(line, "in");
    setPast((p) => [...p, line]);
    const [name, ...args] = line.split(/\s+/);
    const cmd = name.toLowerCase();

    switch (cmd) {
      case "help":
        return print(pad(HELP));
      case "startx":
        return tty ? os.startDesktop() : print("The desktop is already running. You're in it.", "note");
      case "projects":
        print(pad(projects.map((p) => [p.id, p.title.split(" – ")[0]])));
        return print("open <id> shows one of them.", "note");
      case "open": {
        const id = (args[0] ?? "").toLowerCase();
        if (projects.some((p) => p.id === id)) return launch("projects", id);
        return print(id ? `open: no project called '${id}'. Try 'projects'.` : "open: which one? Try 'open rover'.", "err");
      }
      case "demo": {
        const demo = findDemo(args[0]);
        if (demo) return launch("browser", demo.id);
        if (!args[0]) return launch("browser", "");
        return print(`demo: nothing live called '${args[0]}'. Type 'demo' to see them all.`, "err");
      }
      case "about":
        return print(profile.bio);
      case "whoami":
        return print("guest. The person you're looking for is under 'about'.");
      case "experience":
        return print(experience.map((e) => `${e.role}, ${e.org}\n  ${e.time}`).join("\n"));
      case "contact":
        return print(FILES["contact.txt"]());
      case "resume":
        return launch("resume");
      case "ls":
        return print([...Object.keys(FILES), "projects/"].join("   "));
      case "cat": {
        const f = args[0] ?? "";
        if (FILES[f]) return print(FILES[f]());
        return print(f ? `cat: ${f}: No such file` : "cat: which file? Try 'ls'.", "err");
      }
      case "neofetch":
        return print(neofetch(os.info.build), "art");
      case "portrait":
        try {
          const cols = Math.max(40, Math.min(140, parseInt(args[0] ?? "", 10) || (window.innerWidth < 720 ? 44 : 76)));
          return print(await imageToAscii(media.portrait, cols), "art");
        } catch {
          return print("portrait: couldn't load the photo.", "err");
        }
      case "stats":
        try {
          const res = await fetch(`https://api.github.com/users/${profile.handle}`);
          if (!res.ok) throw new Error();
          const d = await res.json();
          return print(pad([["Public repos", String(d.public_repos)], ["Followers", String(d.followers)], ["On GitHub since", String(new Date(d.created_at).getFullYear())]]));
        } catch {
          return print("stats: couldn't reach GitHub. Try again in a minute.", "err");
        }
      case "snake":
      case "pong":
      case "invaders":
      case "guess":
        return setGame(cmd);
      case "clear":
        return setEntries([]);
      case "history":
        return print([...past, line].map((h, i) => `${String(i + 1).padStart(3)}  ${h}`).join("\n"));
      case "echo":
        return print(args.join(" "));
      case "date":
        return print(new Date().toString());
      case "sudo":
        return print("guest is not in the sudoers file. The rover has been informed.", "err");
      case "reboot":
        return os.reboot();
      case "shutdown":
        return os.shutdown();
      case "exit":
        return tty ? os.startDesktop() : os.close("terminal");
      default:
        return print(`${name}: command not found. Try 'help'.`, "err");
    }
  };

  const onKey = (e: React.KeyboardEvent) => {
    if (e.key === "ArrowUp" || e.key === "ArrowDown") {
      e.preventDefault();
      const next = Math.max(0, Math.min(past.length, cursor + (e.key === "ArrowUp" ? 1 : -1)));
      setCursor(next);
      setInput(next ? past[past.length - next] : "");
    } else if (e.key === "Tab" && input.trim()) {
      const parts = input.trimStart().split(/\s+/);
      const pool = parts.length === 1 ? COMMANDS : parts[0] === "open" ? projects.map((p) => p.id) : parts[0] === "demo" ? demos.map((d) => d.id) : parts[0] === "cat" ? Object.keys(FILES) : [];
      const hits = pool.filter((c) => c.startsWith(parts[parts.length - 1]));
      if (!hits.length) return;
      e.preventDefault();
      if (hits.length === 1) setInput([...parts.slice(0, -1), hits[0]].join(" ") + (parts.length === 1 ? " " : ""));
      else print(hits.join("   "), "note");
    }
  };

  const Active = game ? GAMES[game] : null;

  return (
    <div
      ref={scrollRef}
      className={tty ? "term term--tty" : "term"}
      onClick={() => {
        if (!game && !window.getSelection()?.toString()) inputRef.current?.focus({ preventScroll: true });
      }}
    >
      {tty && (
        <>
          <pre className="term__name" role="img" aria-label={profile.name}>
            {NAME}
          </pre>
          <p className="term__greeting">
            <span className="sr-only">{greeting}</span>
            <span aria-hidden="true">{greeting.slice(0, typed)}</span>
          </p>
          {ready && (
            <>
              <p className="term__note">
                Press ENTER to start the desktop,
                <br />
                or type &apos;help&apos; to look around in here.
              </p>
              <button type="button" className="term__start" onClick={os.startDesktop}>
                Start the desktop
              </button>
            </>
          )}
        </>
      )}
      <div aria-live="polite">
        {entries.map((e, i) =>
          e.kind === "in" ? (
            <p key={i} className="term__in">
              <Prompt /> {e.text}
            </p>
          ) : (
            <pre key={i} className={`term__${e.kind}`}>
              {e.text}
            </pre>
          ),
        )}
      </div>
      {Active ? (
        <Active
          onQuit={() => {
            setGame(null);
            // Clear the window's launch argument, so the same game can be opened again.
            if (start) os.open("terminal", "");
          }}
        />
      ) : (
        ready && (
          <form
            className="term__line"
            onSubmit={(e) => {
              e.preventDefault();
              void run(input);
            }}
          >
            <Prompt />
            <input
              ref={inputRef}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={onKey}
              aria-label="Command"
              autoCapitalize="off"
              autoComplete="off"
              autoCorrect="off"
              spellCheck={false}
            />
          </form>
        )
      )}
    </div>
  );
}

function Prompt() {
  return <span className="term__prompt">guest@anasarfeen.dev ~$</span>;
}
