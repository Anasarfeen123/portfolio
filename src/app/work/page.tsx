import type { Metadata } from "next";
import { Desktop } from "@/components/os/Desktop";
import { projects } from "@/data/portfolio";

export const metadata: Metadata = {
  title: "Projects",
  description: `All ${projects.length} projects: agents, computer vision, full-stack platforms, terminal tools and games.`,
};

export default function Work() {
  return <Desktop app="projects" />;
}
