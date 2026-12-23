<div align="center">

# anasarfeen.dev

The personal site of Anas Arfeen, dressed as a small Linux machine.

[![Visit the site](https://img.shields.io/badge/Visit%20the%20site-a84b00?style=for-the-badge)](https://www.anasarfeen.dev)

![The site: an Ubuntu-style desktop with a Projects window open over a purple dune wallpaper](docs/desktop.jpg)

</div>

The site boots, greets you in a text console, and opens an Ubuntu-style desktop where the portfolio lives in draggable windows. The boot-to-desktop idea comes from [fahru.me](https://fahru.me); the code, wallpapers and copy here are its own. The app icons are from [Yaru](https://github.com/ubuntu/yaru), CC BY-SA 4.0 (`public/icons/LICENSE.txt`). The site is not affiliated with Canonical.

## How it works

1. **Boot log**, once per browser tab and only on `/`. Skipped for reduced motion and for links to any other page.
2. **Console** with a typed greeting and a working shell. Enter on an empty line (or the button) starts the desktop.
3. **Desktop**: a dock, a top bar with a calendar and system menu, an Activities overview with search (Ctrl K), three workspaces, right-click menus, notifications, a lock screen, brightness and Night Light, and windows that drag, resize, snap to the edges, tile and shrink into the dock. Battery and connection in the top bar are the visitor's own. The first start opens About Me. On small screens every window fills the screen. The other shortcuts are listed in Settings.
4. **Shut down** and **Reboot**, from the menu or the shell.

The current screen is a `data-phase` attribute on `<html>` (`src/lib/boot.ts`), set by an inline script before first paint. The desktop is always server-rendered underneath.

Style, accent colour, wallpaper, brightness and the dock (side, auto-hide, pins) are attributes on `<html>` too (`src/lib/settings.ts`), saved in localStorage. Until someone picks, the style follows the system theme. To add a wallpaper, add it to `WALLPAPERS` and give it a `[data-wallpaper]` block of colours in `os.css`. That gives the dunes in new colours; a different picture also goes in `Drawing` (`Wallpaper.tsx`).

The wallpapers are SVG drawings (`Wallpaper.tsx`), mostly the same dunes in different colours, except the live one (`Warehouse.tsx`): a canvas warehouse with a rover in it. Click the floor and it plans a route there (breadth-first search over a grid, smoothed by line of sight) while its 15 lidar rays are cast against the shelves. Left alone, it carries boxes from the shelves to the loading bay.

## Pages

Every page is the same desktop with a different window open, and the address always follows the window in front.

- **`/`** the desktop
- **`/work`** the Projects window, **`/work/[id]`** one project (statically generated)
- **`/demos`** the Browser window, **`/demos/[id]`** one live demo running in it. The Browser has tabs and opens any address that allows framing; anything else typed goes to Bing. Sites known to refuse framing get a card with a link instead (`REFUSES` in `BrowserApp.tsx`). Demos are the projects with a `demo` link, plus a few extras in `src/data/demos.ts`
- **`/changelog`** the About Site window, with recent commits from `git log`
- **`/admin`** the git-backed CMS (see below)

Old URLs (`/projects`, `/blog/*`, `/til`) redirect permanently.

## Tech stack

| Layer | Technology |
|---|---|
| Framework | Next.js 16 (App Router), React 19, TypeScript |
| Styling | Hand-written CSS in `src/app/os.css`; Tailwind v4 for the admin and the terminal games |
| Email | Resend (`/api/contact`) |
| Assistant | Groq (`/api/ai-chat`), given the portfolio data |
| Auth | Auth.js v5, GitHub OAuth, JWT sessions, no database |
| Analytics | Vercel Web Analytics |

## Structure

```
content/                  projects.json, profile.json, experience.json (edited via /admin)
src/app/
  os.css                  the desktop's styles and the shared tokens
  globals.css             admin and its charts
src/components/os/
  Desktop.tsx             server wrapper: build hash and recent commits
  Shell.tsx               screens, window list, address syncing
  Log.tsx                 boot and shutdown logs (edit the jokes here)
  Terminal.tsx, games.tsx the shell and its games
  Panel.tsx, Dock.tsx, Overview.tsx, Window.tsx
  Menu.tsx, Notices.tsx, LockScreen.tsx, DeskIcon.tsx
  Wallpaper.tsx, Warehouse.tsx
  files.ts                the terminal's in-memory file system
  *App.tsx                the larger apps, one per file
  apps.tsx, *App.tsx      every app; add one to the `apps` registry and an icon to public/icons/
src/data/                 portfolio.ts (content loader), media.ts (photos), changelog.ts, build-info.ts
```

## Getting started

```bash
npm install
npm run dev        # http://localhost:3000
npm run build && npm run start
```

Copy `.env.example` to `.env.local`. `RESEND_API_KEY` enables the contact form; without it the form fails with a clear message pointing at the email address.

## Admin

`/admin` is a git-backed CMS: sign in with GitHub, edit content, hit Save, and it commits straight to `main` (which redeploys automatically, live in ~30–90s). No database anywhere.

**What's editable:**
- **Projects** (`/admin/projects/*`) — full CRUD over `content/projects.json`, including a screenshot upload and an optional layer breakdown (`architectureLayers`). When it's filled in, the project's page at `/work/[id]` lists the labelled layers; when it's blank, the plain `architecture` list is used instead.
- **Experience** (`/admin/experience/*`) — full CRUD over `content/experience.json`.
- **Profile** (`/admin/profile`) — single-object edit form over `content/profile.json`.
- **Resume** (`/admin/resume`) — replaces `public/Resume.pdf` directly.
- **Analytics** (`/admin/analytics`) — read-only, queries Vercel directly (see `.env.example` for the token setup).

**Security model** — no database, no custom password/session code:
- Identity is 100% delegated to GitHub OAuth. `callbacks.signIn` in `src/auth.ts` rejects any account that isn't `ADMIN_GITHUB_LOGIN` (`src/lib/admin.ts`) *before* a session is ever issued — GitHub authenticates anyone, only that one account gets in.
- Write access uses a **separate** fine-grained GitHub PAT (`GITHUB_CONTENT_TOKEN`), scoped to only this repo with Contents: Read-and-write — independent from the OAuth login, so each is separately revocable. Text files (JSON) go through GitHub's simple Contents API (`src/lib/github-content.ts`); binaries (images, the resume PDF) go through the lower-level Git Data API instead (`src/lib/github-binary.ts`) since the Contents API has a practical ~1MB reliability ceiling for a single write.
- Every `/api/admin/**` route independently re-checks the session (`requireAdminSession()` in `src/lib/admin-auth.ts`) rather than trusting `src/proxy.ts` alone, since the proxy's route matcher is just a string list that's easy to forget to extend later.

**Setup** (you do this yourself — see the full walkthrough in `.env.example`):
1. Create two GitHub OAuth Apps (one prod, one local-dev — a GitHub OAuth App only supports one callback URL) at [github.com/settings/developers](https://github.com/settings/developers)
2. Generate `AUTH_SECRET`: `npx auth secret`
3. Create a fine-grained PAT scoped to just this repo, `Contents: Read and write` only, at [github.com/settings/personal-access-tokens/new](https://github.com/settings/personal-access-tokens/new)
4. Set `AUTH_GITHUB_ID` / `AUTH_GITHUB_SECRET` / `AUTH_SECRET` / `GITHUB_CONTENT_TOKEN` in both `.env.local` (dev OAuth app) and the Vercel dashboard (prod OAuth app)
5. Optional, for `/admin/analytics`: a Vercel personal access token + this project's Project ID (Team ID too, if it's under a Team) — see `.env.example`
6. Optional, for the contribution graph in the GitHub Activity window: `GITHUB_STATS_TOKEN`, a **classic** PAT with only the `read:user` scope (a fine-grained PAT doesn't work for this specific GraphQL field) — see `.env.example`

Until those are set, `/admin` (and, separately, `/admin/analytics`) fails closed with a clear "not configured" error. The contribution graph is the one exception — it's public-facing, so it fails *silently* (just doesn't render) instead.

## License

No license file yet — treat as all-rights-reserved until one is added.

### Private source code

A project whose repository isn't public gets `"trashed": true` in `content/projects.json`. Its page then points to the Trash instead of a link that would 404.
