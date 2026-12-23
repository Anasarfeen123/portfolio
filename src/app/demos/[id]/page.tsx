import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Desktop } from "@/components/os/Desktop";
import { demos, findDemo } from "@/data/demos";

export function generateStaticParams() {
  return demos.map((d) => ({ id: d.id }));
}

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const d = findDemo((await params).id);
  if (!d) return {};
  return {
    title: `${d.title}, live`,
    description: d.blurb,
    openGraph: { title: d.title, description: d.blurb, ...(d.image ? { images: [d.image] } : {}) },
  };
}

/** The desktop with the browser already on this demo. */
export default async function DemoRoute({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!findDemo(id)) notFound();
  return <Desktop app="browser" arg={id} />;
}
