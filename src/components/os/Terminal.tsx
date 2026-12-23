"use client";

import { useEffect, useRef, useState } from "react";
import { media } from "@/data/media";
import { demos, findDemo } from "@/data/demos";
import { experience, profile, projects } from "@/data/portfolio";
import { imageToAscii } from "@/lib/ascii";
import { useOs } from "./context";
import { HOME, find, names, put, remove, resolve, show, tree } from "./files";
import { GuessGame, InvadersGame, PongGame, SnakeGame } from "./games";

type Kind = "in" | "out" | "err" | "note" | "art";
/** `cwd` is for "in" lines; `list` is a folder listing, coloured like ls. */
type Entry = { kind: Kind; text: string; cwd?: string; list?: { name: string; dir: boolean }[] };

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

const HELP: [string, string][] = [
  ["startx", "start the desktop"],
  ["projects", "list every project"],
  ["demo <id>", "run a live demo, e.g. demo tetris"],
  ["open <id>", "open a project, e.g. open rover"],
  ["about", "who I am"],
  ["experience", "clubs and roles"],
  ["contact", "where to reach me"],
  ["resume", "open my résumé"],
  ["ls, cd, cat, tree, pwd", "look around: this is a real folder tree"],
  ["mkdir, touch, rm, echo > file", "change it"],
  ["neofetch", "about this machine"],
  ["portrait", "me, in characters"],
  ["stats", "live GitHub numbers"],
  ["snake, pong, invaders, guess", "games"],
  ["clear, history, echo, date", "the usual"],
  ["reboot, shutdown", "also the usual"],
];

const COMMANDS = [
  "startx", "projects", "demo", "open", "about", "experience", "contact", "resume", "ls", "cd", "pwd", "tree", "mkdir", "touch", "rm", "uname", "hostname", "apt", "cat", "neofetch", "portrait",
  "stats", "snake", "pong", "invaders", "guess", "clear", "history", "echo", "date", "reboot", "shutdown", "help",
  "whoami", "sudo", "exit",
];

const PATH_COMMANDS = ["cat", "cd", "ls", "tree", "rm", "touch", "mkdir"];
/** Every path that could complete what has been typed so far. */
function pathsFor(typed: string, cwd: string[]) {
  const base = typed.slice(0, typed.lastIndexOf("/") + 1);
  const dir = find(resolve(cwd, base || "."));
  return typeof dir === "object" ? names(dir).map((n) => base + n + (typeof dir[n] === "object" ? "/" : "")) : [];
}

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
  const [cwd, setCwd] = useState(HOME);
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

  const print = (text: string, kind: Kind = "out") => setEntries((e) => [...e, { kind, text, cwd: show(cwd) }]);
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
    // `… > file` and `… >> file` write what the command would have printed.
    const [, left, arrow, target] = line.match(/^(.*?)\s*(>>?)\s*(\S+)$/) ?? [null, line];
    const [name, ...args] = left.split(/\s+/);
    const flags = args.filter((a) => a.startsWith("-")).join("");
    const paths = args.filter((a) => !a.startsWith("-"));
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
        return print(String(find([...HOME, "contact.txt"]) ?? "That file is gone. Did you rm it?"));
      case "resume":
        return launch("resume");
      case "pwd":
        return print(`/${cwd.join("/")}`);
      case "cd": {
        const to = resolve(cwd, paths[0]);
        const node = find(to);
        if (node === undefined) return print(`cd: ${paths[0]}: No such file or directory`, "err");
        if (typeof node === "string") return print(`cd: ${paths[0]}: Not a directory`, "err");
        return setCwd(to);
      }
      case "ls": {
        const node = find(resolve(cwd, paths[0] ?? "."));
        if (node === undefined) return print(`ls: cannot access '${paths[0]}': No such file or directory`, "err");
        if (typeof node === "string") return print(paths[0]);
        const list = names(node).map((n) => ({ name: n, dir: typeof node[n] === "object" }));
        if (flags.includes("l")) {
          return print(list.map((f) => `${f.dir ? "drwxr-xr-x" : "-rw-r--r--"}  guest  ${String(f.dir ? Object.keys(node[f.name]).length : new Blob([node[f.name] as string]).size).padStart(6)}  ${f.name}${f.dir ? "/" : ""}`).join("\n"));
        }
        return setEntries((e) => [...e, { kind: "out", text: "", list }]);
      }
      case "tree": {
        const node = find(resolve(cwd, paths[0] ?? "."));
        return typeof node === "object" ? print(`${paths[0] ?? "."}\n${tree(node)}`) : print(`tree: ${paths[0]}: Not a directory`, "err");
      }
      case "cat": {
        if (!paths.length) return print("cat: which file? Try 'ls'.", "err");
        for (const p of paths) {
          const node = find(resolve(cwd, p));
          if (typeof node === "string") print(node);
          else print(`cat: ${p}: ${node ? "Is a directory" : "No such file or directory"}`, "err");
        }
        return;
      }
      case "mkdir":
      case "touch":
        if (!paths.length) return print(`${cmd}: missing operand`, "err");
        for (const p of paths) {
          const at = resolve(cwd, p);
          if (find(at) !== undefined) {
            if (cmd === "mkdir") print(`mkdir: cannot create directory '${p}': File exists`, "err");
          } else if (!put(at, cmd === "mkdir" ? {} : "")) print(`${cmd}: cannot create '${p}': No such file or directory`, "err");
        }
        return;
      case "rm":
        if (!paths.length) return print("rm: missing operand", "err");
        for (const p of paths) {
          const at = resolve(cwd, p);
          const node = find(at);
          if (node === undefined) print(`rm: cannot remove '${p}': No such file or directory`, "err");
          else if (typeof node === "object" && !/r/i.test(flags)) print(`rm: cannot remove '${p}': Is a directory`, "err");
          else if (at.every((part, i) => cwd[i] === part)) print(`rm: refusing to remove '${p}': you are standing in it`, "err");
          else remove(at);
        }
        return;
      case "uname":
        return print(flags.includes("a") ? `Next.js anasarfeen ${os.info.build ?? ""} ${navigator.platform}` : "Next.js");
      case "hostname":
        return print("anasarfeen");
      case "apt":
      case "apt-get":
        return print("E: Could not open lock file /var/lib/dpkg/lock-frontend - open (13: Permission denied)\nE: Unable to acquire the dpkg frontend lock, are you root?", "err");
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
        {
          const text = args.join(" ").replace(/^(["'])(.*)\1$/, "$2");
          if (!target) return print(text);
          const at = resolve(cwd, target);
          const old = find(at);
          if (typeof old === "object") return print(`bash: ${target}: Is a directory`, "err");
          if (!put(at, arrow === ">>" && old ? `${old}\n${text}` : text)) print(`bash: ${target}: No such file or directory`, "err");
          return;
        }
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
      const pool = parts.length === 1 ? COMMANDS : parts[0] === "open" ? projects.map((p) => p.id) : parts[0] === "demo" ? demos.map((d) => d.id) : PATH_COMMANDS.includes(parts[0]) ? pathsFor(parts[parts.length - 1], cwd) : [];
      const hits = pool.filter((c) => c.startsWith(parts[parts.length - 1]));
      if (!hits.length) return;
      e.preventDefault();
      if (hits.length === 1) setInput([...parts.slice(0, -1), hits[0]].join(" ") + (parts.length === 1 ? " " : ""));
      else {
        // Fill in as much as every match agrees on, like bash.
        let same = hits[0];
        while (!hits.every((h) => h.startsWith(same))) same = same.slice(0, -1);
        if (same.length > parts[parts.length - 1].length) setInput([...parts.slice(0, -1), same].join(" "));
        else print(hits.join("   "), "note");
      }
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
              <Prompt cwd={e.cwd!} /> {e.text}
            </p>
          ) : (
            <pre key={i} className={e.list ? "term__ls" : `term__${e.kind}`}>
              {e.list ? e.list.map((f) => <span key={f.name} className={f.dir ? "term__dir" : undefined}>{f.name}</span>) : e.text}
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
            <Prompt cwd={show(cwd)} />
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

function Prompt({ cwd }: { cwd: string }) {
  return (
    <span className="term__prompt">
      guest@anasarfeen<i>:</i>
      <b>{cwd}</b>
      <i>$</i>
    </span>
  );
}
