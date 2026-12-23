import { getAutohide, getDock } from "@/lib/settings";
import type { Rect } from "./Window";

/** Height of the top bar and thickness of the dock; os.css has the same numbers. */
export const BAR = 32;
export const DOCK = 70;
export const WORKSPACES = 3;
export const isSmall = () => window.innerWidth <= 720;

/** The part of the screen windows may use. */
export function workArea(): Rect {
  const dock = isSmall() || getAutohide() ? 0 : DOCK;
  const left = getDock() === "left" ? dock : 0;
  return { x: left, y: BAR, w: window.innerWidth - left, h: window.innerHeight - BAR - (dock - left) };
}
