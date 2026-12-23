// Projects, profile and experience live in content/*.json: git-backed and
// edited through /admin. `journey` and `skillClusters` change rarely and stay
// hardcoded below. This module is imported by client components too, so it
// uses static JSON imports (inlined at build time) rather than node:fs. An
// admin edit shows up after the redeploy its commit triggers (~30–90s); the
// admin dashboard itself reads live from the GitHub API instead.
import projectsData from "../../content/projects.json";
import profileData from "../../content/profile.json";
import experienceData from "../../content/experience.json";

export type ProjectCategory =
  | "AI & Machine Learning"
  | "Full-Stack Platforms"
  | "Systems & Tools"
  | "Games & Simulations"
  | "Data Science";

export const projectCategories: ProjectCategory[] = [
  "AI & Machine Learning",
  "Full-Stack Platforms",
  "Systems & Tools",
  "Games & Simulations",
  "Data Science",
];

/** One labeled layer/component of a project's architecture, used by the 3D
 * exploded-diagram view in ProjectDetailsModal. Optional and additive — when
 * absent, the diagram auto-derives generic layers from `architecture`
 * instead (see ArchitectureDiagram.tsx), so every project already has a
 * usable diagram without needing this filled in. */
export interface ArchitectureLayer {
  label: string;
  description: string;
  /** Subset of the project's full `technologies` list, scoped to this layer specifically. */
  technologies?: string[];
}

export type Project = {
  id: string;
  repoName: string;
  title: string;
  category: ProjectCategory;
  /** Shown in the homepage 3D carousel. Everything (featured or not) appears on /projects. */
  featured?: boolean;
  signal: string;
  problem: string;
  architecture: string[];
  impact: string;
  technologies: string[];
  github: string;
  /** The repository is private, so its source is shown in the Trash instead of linked. */
  trashed?: boolean;
  demo?: string;
  image?: string;
  /** Extra repos/services that belong to the same product (API, admin, mobile client, sibling repos). */
  links?: { label: string; href: string }[];
  /** Optional richer breakdown for the 3D architecture diagram — see ArchitectureLayer. */
  architectureLayers?: ArchitectureLayer[];
};

export type LogEntry = {
  year: string;
  label: string;
  detail: string;
  highlight?: string;
};

export type ExperienceEntry = {
  id: string;
  role: string;
  org: string;
  icon: "microsoft" | "linux" | "hackclub";
  time: string;
  notes: string[];
};

export type Profile = {
  name: string;
  handle: string;
  avatar: string;
  role: string;
  statement: string;
  bio: string;
  location: string;
  email: string;
  github: string;
  linkedin: string;
  portfolio: string;
  resume: string;
  education: string;
  highlights: { label: string; value: string }[];
};

export const profile: Profile = profileData as Profile;

export const journey: LogEntry[] = [
  {
    year: "2022 – 2024",
    label: "Foundations & Systems Curiosity",
    detail: "Built the core engineering layer: deep dive into C++, Python, object-oriented programming, data structures, algorithms, and Linux environment mastery.",
    highlight: "Linux & Algorithms Focus",
  },
  {
    year: "2025",
    label: "VIT Chennai & Builder Ecosystems",
    detail: "Entered B.Tech CSE at VIT Chennai. Immersion in technical clubs: Microsoft Innovations Club, Linux User Group, and Hack Club.",
    highlight: "Community & Peer Code",
  },
  {
    year: "2025 – 2026",
    label: "AI Agents & Computer Vision",
    detail: "Shifted into artificial intelligence: PyTorch, reinforcement learning, ResNet50 vision models, terminal media tools, and open-source GitHub releases.",
    highlight: "Deep Learning & Vision",
  },
  {
    year: "2026 – Present",
    label: "AI/ML Co-Lead & Technical Mentorship",
    detail: "Appointed AI/ML Co-Lead at Microsoft Innovations Club. Spearheading student AI workshops, hands-on hackathons, and production-ready system builds.",
    highlight: "Leadership & Community",
  },
];

export const skillClusters = [
  {
    label: "AI, LLM Agents & Vision",
    description: "Reinforcement learning, LLM-driven agents, RAG & facial similarity",
    modules: ["PyTorch", "Stable-Baselines3", "PPO", "ResNet50", "OpenCV", "Gemini / Ollama", "RAG"],
  },
  {
    label: "Full-Stack Platforms",
    description: "Multi-service products with real backends and real users",
    modules: ["Next.js", "TypeScript", "PostgreSQL", "Supabase", "Go", "Kotlin Multiplatform"],
  },
  {
    label: "Systems & Terminal UIs",
    description: "Terminal-first tools, media engines & cellular automata",
    modules: ["Python", "Curses", "Pygame", "C++", "Arch Linux", "Hyprland"],
  },
  {
    label: "Environment & Tooling",
    description: "Developer power workflow automation",
    modules: ["Linux CLI", "Git & GitHub", "Jupyter", "Neovim", "GNU GPL v3"],
  },
];

export const projects: Project[] = projectsData as Project[];

export const experience: ExperienceEntry[] = experienceData as ExperienceEntry[];
