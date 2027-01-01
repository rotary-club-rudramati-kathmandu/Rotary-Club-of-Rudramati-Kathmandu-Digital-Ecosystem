import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { connection } from "next/server";
import { getMembershipAccess } from "@/lib/membership";
import { getMemberProjectBySlug, formatClubDate } from "@/lib/content";

export const metadata: Metadata = { title: "Member project", robots: { index: false, follow: false } };
export const instant = false;

export default async function MemberProjectPage({ params }: { params: Promise<{ slug: string }> }) {
  await connection();
  const { slug } = await params;
  const access = await getMembershipAccess();
  if (access.kind === "unauthenticated") redirect("/login");
  if (access.kind === "pending") redirect("/pending-approval");
  if (access.kind === "rejected" || access.kind === "revoked") redirect("/membership-unavailable");
  if (access.kind === "profile-missing") redirect("/access-denied");
  const project = await getMemberProjectBySlug(slug);
  if (!project) notFound();
  return (
    <main id="main" className="shell max-w-3xl py-12 lg:py-16">
      <p className="eyebrow">{project.category}</p>
      <h1 className="mt-5 text-[1.75rem] font-bold text-navy">{project.title}</h1>
      <p className="mt-3 text-[14px] text-body">{project.summary}</p>
      <p className="mt-2 text-[13px] text-muted">{project.project_date ? formatClubDate(project.project_date) : "Published project"}{project.location ? ` · ${project.location}` : ""}</p>
      {project.image_url ? <img src={project.image_url} alt={project.title} className="my-8 aspect-video w-full rounded-card object-cover" /> : null}
      <div className="whitespace-pre-line text-[16px] leading-[1.75] text-body">{project.body || project.summary}</div>
      <p className="mt-10"><Link href="/member/projects" className="font-semibold text-royal">← All projects</Link></p>
    </main>
  );
}
