import type { Rect } from "./Window";

/** Height of the top bar and width of the dock; os.css has the same numbers. */
export const BAR = 32;
export const DOCK = 70;
export const isSmall = () => window.innerWidth <= 720;

/** The part of the screen windows may use. */
export function workArea(): Rect {
  const x = isSmall() ? 0 : DOCK;
  return { x, y: BAR, w: window.innerWidth - x, h: window.innerHeight - BAR };
}
