import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { experience, profile, projects } from "@/data/portfolio";

export const metadata: Metadata = { title: "Admin", robots: { index: false, follow: false } };

/** Overview: one row per editable area, with a count from the deployed build.
 * Each editor reads live from GitHub, so it can be ahead of these numbers for
 * the ~30–90s a redeploy takes after a save. */
export default function AdminOverviewPage() {
  const areas = [
    { href: "/admin/projects", title: "Projects", meta: `${projects.length} projects · ${projects.filter((p) => p.featured).length} featured` },
    { href: "/admin/experience", title: "Experience", meta: `${experience.length} roles` },
    { href: "/admin/profile", title: "Profile", meta: `${profile.name} · ${profile.role}` },
    { href: "/admin/resume", title: "Résumé", meta: "Replace public/Resume.pdf" },
    { href: "/admin/analytics", title: "Analytics", meta: "Vercel Web Analytics" },
  ];

  return (
    <div className="admin-page-inner">
      <div className="admin-page-header">
        <div>
          <div className="kicker">Admin</div>
          <h1 className="admin-page-title">Overview</h1>
        </div>
      </div>
      <div className="admin-post-list">
        {areas.map((a) => (
          <Link key={a.href} href={a.href} className="admin-post-row">
            <div>
              <div className="admin-post-row-title">{a.title}</div>
              <div className="admin-post-row-meta">{a.meta}</div>
            </div>
            <ArrowRight size={14} />
          </Link>
        ))}
      </div>
    </div>
  );
}
