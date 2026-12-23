import type { AppId } from "./context";

/** App icons, from Ubuntu's Yaru theme (public/icons/LICENSE.txt). */
export function AppIcon({ id, size }: { id: AppId | "folder"; size: number }) {
  // eslint-disable-next-line @next/next/no-img-element
  return <img className="appicon" src={`/icons/${id}.png`} width={size} height={size} alt="" draggable={false} />;
}
