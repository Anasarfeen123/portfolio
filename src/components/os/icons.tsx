"use client";

import { useSyncExternalStore } from "react";
import { getAccent, subscribeSettings } from "@/lib/settings";
import type { AppId } from "./context";

/** App icons, from Ubuntu's Yaru theme (public/icons/LICENSE.txt). As there,
 * folders take the accent colour. */
export function AppIcon({ id, size }: { id: AppId | "folder"; size: number }) {
  const accent = useSyncExternalStore(subscribeSettings, getAccent, () => "orange" as const);
  const tinted = accent !== "orange" && (id === "folder" || id === "projects");
  // eslint-disable-next-line @next/next/no-img-element
  return <img className="appicon" src={tinted ? `/icons/accent/${accent}-${id}.png` : `/icons/${id}.png`} width={size} height={size} alt="" draggable={false} />;
}
