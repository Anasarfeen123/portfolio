import type { Metadata, Viewport } from "next";
import { Ubuntu_Sans, Ubuntu_Sans_Mono, VT323 } from "next/font/google";
import Script from "next/script";
import { Analytics } from "@vercel/analytics/next";
import { bootInitScript } from "@/lib/boot";
import { settingsInitScript } from "@/lib/settings";
import "./globals.css";
import "./os.css";

// Ubuntu Sans is the desktop's interface face and Ubuntu Sans Mono its
// terminal; VT323 is the boot log and the text console before the desktop.
const sans = Ubuntu_Sans({ variable: "--font-sans", subsets: ["latin"], weight: "variable" });
const dos = VT323({ variable: "--font-dos", subsets: ["latin"], weight: "400" });
const mono = Ubuntu_Sans_Mono({ variable: "--font-mono", subsets: ["latin"], weight: "variable", preload: false });

const title = "Anas Arfeen, AI Engineer";
const description =
  "Anas Arfeen builds things that make their own decisions: reinforcement-learning agents, LLM tools, computer vision, and full-stack apps real students use.";

export const metadata: Metadata = {
  metadataBase: new URL("https://anasarfeen.dev"),
  title: { default: title, template: "%s · Anas Arfeen" },
  description,
  openGraph: { type: "website", siteName: "Anas Arfeen", title, description },
  twitter: { card: "summary_large_image", title, description },
};

export const viewport: Viewport = { themeColor: "#1d1d1d" };

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" data-theme="dark" suppressHydrationWarning className={`${sans.variable} ${dos.variable} ${mono.variable}`}>
      <body>
        {/* Picks the first screen before anything paints (lib/boot.ts). */}
        <Script id="boot-init" strategy="beforeInteractive" dangerouslySetInnerHTML={{ __html: settingsInitScript + bootInitScript }} />
        {children}
        <Analytics />
      </body>
    </html>
  );
}
