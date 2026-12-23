import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Desktop } from "@/components/os/Desktop";
import { projects } from "@/data/portfolio";

export function generateStaticParams() {
  return projects.map((p) => ({ id: p.id }));
}

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const { id } = await params;
  const p = projects.find((x) => x.id === id);
  if (!p) return {};
  return {
    title: p.title.split(" – ")[0],
    description: p.signal,
    openGraph: { title: p.title, description: p.signal, ...(p.image ? { images: [p.image] } : {}) },
  };
}

/** The desktop with this project's window already open. */
export default async function ProjectRoute({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!projects.some((p) => p.id === id)) notFound();
  return <Desktop app="projects" arg={id} />;
}
