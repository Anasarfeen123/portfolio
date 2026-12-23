import { buildInfo } from "@/data/build-info";
import { changelog } from "@/data/changelog";
import type { AppId } from "./context";
import { Shell } from "./Shell";

/** Server wrapper: reads the git facts at build time and hands them over. */
export function Desktop({ app, arg }: { app?: AppId; arg?: string }) {
  return <Shell info={{ build: buildInfo?.shortHash ?? null, log: changelog.slice(0, 30) }} initial={app && { app, arg }} />;
}
