import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  typescript: {
    ignoreBuildErrors: true,
  },
  // The default corner is where the dock keeps its app grid button.
  devIndicators: { position: "bottom-right" },
  images: {
    unoptimized: true,
  },
  turbopack: {
    root: process.cwd(),
  },
  // Old URLs from the previous version of the site, so shared links and
  // search results land somewhere sensible instead of a 404.
  async redirects() {
    return [
      { source: "/projects", destination: "/work", permanent: true },
      { source: "/blog/:path*", destination: "/", permanent: true },
      // Renamed, or folded into another project.
      ...["work", "demos"].map((p) => ({ source: `/${p}/clanofcode`, destination: `/${p}/triage_tag`, permanent: true })),
      { source: "/work/vit_recommendor", destination: "/work/collego", permanent: true },
      { source: "/til", destination: "/", permanent: true },
    ];
  },
};

export default nextConfig;
