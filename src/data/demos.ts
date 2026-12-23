import { projects } from "./portfolio";

/** Something of mine that runs in a browser, shown in the Browser app. */
export type Demo = { id: string; title: string; blurb: string; url: string; image?: string; github: string; project?: boolean };

/** Live, but without a project entry of their own. */
const extras: Demo[] = [
  {
    id: "arcade",
    title: "Anas's Arcade",
    blurb: "Snake, Tetris, Brick Breaker and the Game of Life. They play themselves until you take over.",
    url: "https://anasarfeen123.github.io/arcade/",
    image: "/projects/arcade.jpg",
    github: "https://github.com/Anasarfeen123/arcade",
  },
  {
    id: "os_plays",
    title: "OS Plays",
    blurb: "Operating systems you can walk into: deadlock, CPU scheduling and paging as places.",
    url: "https://anasarfeen123.github.io/os-plays/",
    image: "/projects/os_plays.jpg",
    github: "https://github.com/Anasarfeen123/os-plays",
  },
  {
    id: "lumen_learn",
    title: "Lumen Learn",
    blurb: "A reading and spelling game for dyslexic learners. No timers, and every word can be heard.",
    url: "https://lumen-learn.onrender.com",
    image: "/projects/lumen_learn.jpg",
    github: "https://github.com/Anasarfeen123/lumen-learn",
  },
];

const fromProjects: Demo[] = projects.flatMap((p) =>
  p.demo ? [{ id: p.id, title: p.title.split(" – ")[0], blurb: p.signal, url: p.demo, image: p.image, github: p.github, project: true }] : [],
);

export const demos: Demo[] = [...extras, ...fromProjects.filter((d) => !extras.some((e) => e.id === d.id))];

export const findDemo = (id?: string) => demos.find((d) => d.id === id);

/** These sites send `frame-ancestors 'none'`, so a browser refuses to show
 * them inside another page. To embed one, allow this site in its headers
 * first, then remove it here. */
const NO_FRAME = ["vitc-signal-map.mobius-api-monitor.workers.dev", "rival-battle.mobius-api-monitor.workers.dev", "symptom-checker-five.vercel.app", "lumen-learn.onrender.com"];

const host = (d: Demo) => new URL(d.url).host;
export const canEmbed = (d: Demo) => !NO_FRAME.includes(host(d));

/** Free hosting that goes to sleep when nobody is visiting. */
export const mayBeAsleep = (d: Demo) => host(d).endsWith(".onrender.com");
