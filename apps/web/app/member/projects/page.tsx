import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { getMembershipAccess } from "@/lib/membership";
import { getMemberProjects, formatClubDate } from "@/lib/content";

export const metadata: Metadata = { title: "Member projects", robots: { index: false, follow: false } };
export const instant = false;

export default async function MemberProjectsPage() {
  await connection();
  const access = await getMembershipAccess();
  if (access.kind === "unauthenticated") redirect("/login");
  if (access.kind === "pending") redirect("/pending-approval");
  if (access.kind === "rejected" || access.kind === "revoked") redirect("/membership-unavailable");
  if (access.kind === "profile-missing") redirect("/access-denied");
  const projects = await getMemberProjects();
  return (
    <main id="main" className="shell max-w-5xl py-12 lg:py-16">
      <p className="eyebrow">Member projects</p>
      <h1 className="mt-5 text-[1.75rem] font-bold text-navy">Published projects</h1>
      {projects.length ? (
        <ul className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {projects.map((item) => (
            <li key={item.id} className="rounded-card border border-line bg-white p-6 shadow-card">
              {item.image_url ? <img src={item.image_url} alt={item.title} className="mb-4 aspect-video w-full rounded-[4px] object-cover" /> : null}
              <h2 className="text-[18px] font-bold text-navy">{item.title}</h2>
              <p className="mt-3 text-[14px] text-body">{item.summary}</p>
              <p className="mt-2 text-[13px] text-muted">{item.project_date ? formatClubDate(item.project_date) : "Published project"}</p>
              <Link href={`/member/projects/${item.slug}`} className="mt-4 inline-flex text-[14px] font-semibold text-royal">Read more</Link>
            </li>
          ))}
        </ul>
      ) : <p className="mt-8 text-[14px] text-body">No published projects.</p>}
    </main>
  );
}
