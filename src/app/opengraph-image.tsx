import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";
import { projects } from "@/data/portfolio";

export const size = { width: 1200, height: 630 };
export const contentType = "image/png";
export const alt = "Anas Arfeen's desktop: a small orange rover on purple dunes, in front of a low sun";

/** The desktop's own wallpaper (Wallpaper.tsx), as a picture. */
export default async function OpengraphImage() {
  const dunes = await readFile(join(process.cwd(), "src/app/opengraph-dunes.jpg"), "base64");
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", color: "#fff" }}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={`data:image/jpeg;base64,${dunes}`} width={1200} height={630} alt="" style={{ position: "absolute", top: 0, left: 0 }} />
        <div style={{ display: "flex", flexDirection: "column", padding: "76px 70px" }}>
          <span style={{ fontSize: 104, letterSpacing: -3, lineHeight: 1 }}>Anas Arfeen</span>
          <span style={{ fontSize: 33, marginTop: 24, width: 520, lineHeight: 1.35 }}>I build things that make their own decisions.</span>
          <span style={{ fontSize: 33, marginTop: 10 }}>{`${projects.length} projects and one rover.`}</span>
        </div>
      </div>
    ),
    size,
  );
}
