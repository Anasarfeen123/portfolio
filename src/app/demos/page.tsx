import type { Metadata } from "next";
import { Desktop } from "@/components/os/Desktop";
import { demos } from "@/data/demos";

export const metadata: Metadata = {
  title: "Live demos",
  description: `${demos.length} projects you can use right now in your browser.`,
};

export default function Demos() {
  return <Desktop app="browser" />;
}
