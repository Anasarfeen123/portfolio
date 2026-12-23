import type { Metadata } from "next";
import { Desktop } from "@/components/os/Desktop";

export const metadata: Metadata = {
  title: "About this site",
  description: "How this site is built, and what changed recently.",
};

export default function Changelog() {
  return <Desktop app="site" />;
}
