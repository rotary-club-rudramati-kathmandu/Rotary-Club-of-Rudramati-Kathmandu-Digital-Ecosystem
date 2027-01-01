import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { connection } from "next/server";
import { getMembershipAccess } from "@/lib/membership";
import { getMemberNewsBySlug, formatClubDate } from "@/lib/content";

export const metadata: Metadata = { title: "Member news article", robots: { index: false, follow: false } };
export const instant = false;

export default async function MemberNewsArticlePage({ params }: { params: Promise<{ slug: string }> }) {
  await connection();
  const { slug } = await params;
  const access = await getMembershipAccess();
  if (access.kind === "unauthenticated") redirect("/login");
  if (access.kind === "pending") redirect("/pending-approval");
  if (access.kind === "rejected" || access.kind === "revoked") redirect("/membership-unavailable");
  if (access.kind === "profile-missing") redirect("/access-denied");
  const article = await getMemberNewsBySlug(slug);
  if (!article) notFound();
  return (
    <main id="main" className="shell max-w-3xl py-12 lg:py-16">
      <p className="eyebrow">{article.category}</p>
      <h1 className="mt-5 text-[1.75rem] font-bold text-navy">{article.title}</h1>
      <p className="mt-3 text-[14px] text-body">{article.summary}</p>
      {article.published_at ? <p className="mt-2 text-[13px] text-muted">Published {formatClubDate(article.published_at)}</p> : null}
      {article.cover_image_url ? <img src={article.cover_image_url} alt={article.title} className="my-8 aspect-video w-full rounded-card object-cover" /> : null}
      <div className="whitespace-pre-line text-[16px] leading-[1.75] text-body">{article.body || article.summary}</div>
      <p className="mt-10"><Link href="/member/news" className="font-semibold text-royal">← All news</Link></p>
    </main>
  );
}
