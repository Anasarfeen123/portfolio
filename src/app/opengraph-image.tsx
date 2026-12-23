import { ImageResponse } from "next/og";
import { projects } from "@/data/portfolio";

export const size = { width: 1200, height: 630 };
export const contentType = "image/png";
export const alt = "Anas Arfeen's desktop: a purple and orange wallpaper with a small rover on it";

const eye = { width: 62, height: 74, borderRadius: 40, background: "#fff", display: "flex", alignItems: "flex-end", justifyContent: "center", paddingBottom: 12 } as const;
const pupil = { width: 32, height: 32, borderRadius: 32, background: "#12292e" } as const;

export default function OpengraphImage() {
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", background: "linear-gradient(120deg, #2c0a28 0%, #77216f 45%, #e95420 100%)", color: "#fff" }}>
        <div style={{ display: "flex", justifyContent: "space-between", padding: "14px 28px", background: "#1d1d1d", fontSize: 26 }}>
          <span>Activities</span>
          <span>anasarfeen.dev</span>
        </div>
        <div style={{ display: "flex", flex: 1, alignItems: "center", justifyContent: "space-between", padding: "0 80px" }}>
          <div style={{ display: "flex", flexDirection: "column" }}>
            <span style={{ fontSize: 112, letterSpacing: -3, lineHeight: 1 }}>Anas Arfeen</span>
            <span style={{ fontSize: 34, marginTop: 24, color: "#f3dcea" }}>I build things that make their own decisions.</span>
            <span style={{ fontSize: 34, marginTop: 6, color: "#f3dcea" }}>{`${projects.length} projects and one rover.`}</span>
          </div>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: 18, width: 230, height: 206, borderRadius: 60, background: "#ff7043" }}>
            <div style={eye}><div style={pupil} /></div>
            <div style={eye}><div style={pupil} /></div>
          </div>
        </div>
      </div>
    ),
    size,
  );
}
