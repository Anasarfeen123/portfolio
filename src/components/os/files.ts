import { photos } from "@/data/media";
import { profile, projects, skillClusters } from "@/data/portfolio";

/** The terminal's file system. It lives in memory: changes last until the
 * page is reloaded, and every terminal sees them. */
export type Dir = { [name: string]: Dir | string };

const project = (p: (typeof projects)[number]) => {
  const dir: Dir = {
    "README.md": `# ${p.title}\n\n${p.signal}\n\n## Why it exists\n${p.problem}\n\n## How it turned out\n${p.impact}\n\nBuilt with ${p.technologies.join(", ")}.`,
  };
  if (p.demo) dir["demo.url"] = p.demo;
  if (!p.trashed) dir["source.url"] = p.github;
  return dir;
};

const root: Dir = {
  etc: {
    hostname: "anasarfeen",
    "os-release": 'NAME="anasarfeen.dev"\nPRETTY_NAME="A website dressed as Linux"\nHOME_URL="https://anasarfeen.dev"',
  },
  home: {
    guest: {
      "bio.txt": profile.bio,
      "contact.txt": `Email     ${profile.email}\nGitHub    ${profile.github}\nLinkedIn  ${profile.linkedin}`,
      "education.txt": profile.education,
      "skills.txt": skillClusters.map((c) => `${c.label}\n  ${c.modules.join(", ")}`).join("\n"),
      pictures: Object.fromEntries(photos.map((p) => [p.src.split("/").pop()!, p.caption])),
      projects: Object.fromEntries(projects.map((p) => [p.id, project(p)])),
    },
  },
};

export const HOME = ["home", "guest"];

/** Where a typed path leads, starting from `cwd`. */
export function resolve(cwd: string[], path = "~"): string[] {
  const out = path.startsWith("/") ? [] : path === "~" || path.startsWith("~/") ? [...HOME] : [...cwd];
  for (const part of path.replace(/^~/, "").split("/")) {
    if (part === "..") out.pop();
    else if (part && part !== ".") out.push(part);
  }
  return out;
}

export function find(at: string[]): Dir | string | undefined {
  let node: Dir | string | undefined = root;
  for (const part of at) node = typeof node === "object" && Object.hasOwn(node, part) ? node[part] : undefined;
  return node;
}

/** Put something at a path. False if its folder doesn't exist. */
export function put(at: string[], node: Dir | string): boolean {
  const dir = find(at.slice(0, -1));
  if (!at.length || typeof dir !== "object") return false;
  dir[at[at.length - 1]] = node;
  return true;
}

export function remove(at: string[]) {
  const dir = find(at.slice(0, -1));
  if (typeof dir === "object") delete dir[at[at.length - 1]];
}

export const names = (dir: Dir) => Object.keys(dir).sort((a, b) => a.localeCompare(b));

/** A path as the prompt shows it, with the home folder as ~. */
export function show(at: string[]) {
  const path = `/${at.join("/")}`;
  const home = `/${HOME.join("/")}`;
  return path === home || path.startsWith(`${home}/`) ? `~${path.slice(home.length)}` : path;
}

export function tree(dir: Dir, indent = ""): string {
  const list = names(dir);
  return list
    .map((n, i) => {
      const last = i === list.length - 1;
      const child = dir[n];
      return `${indent}${last ? "└── " : "├── "}${n}${typeof child === "object" && Object.keys(child).length ? `\n${tree(child, indent + (last ? "    " : "│   "))}` : ""}`;
    })
    .join("\n");
}
