import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { getMembershipAccess } from "@/lib/membership";
import { getMemberNews } from "@/lib/content";
import { formatClubDate } from "@/lib/content";

export const metadata: Metadata = { title: "Member news", robots: { index: false, follow: false } };
export const instant = false;

export default async function MemberNewsPage() {
  await connection();
  const access = await getMembershipAccess();
  if (access.kind === "unauthenticated") redirect("/login");
  if (access.kind === "pending") redirect("/pending-approval");
  if (access.kind === "rejected" || access.kind === "revoked") redirect("/membership-unavailable");
  if (access.kind === "profile-missing") redirect("/access-denied");
  const articles = await getMemberNews();
  return (
    <main id="main" className="shell max-w-5xl py-12 lg:py-16">
      <p className="eyebrow">Member news</p>
      <h1 className="mt-5 text-[1.75rem] font-bold text-navy">News & updates</h1>
      {articles.length ? (
        <ul className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {articles.map((item) => (
            <li key={item.id} className="rounded-card border border-line bg-white p-6 shadow-card">
              <p className="text-[12px] font-semibold text-muted">{formatClubDate(item.published_at)}</p>
              <h2 className="mt-2 text-[18px] font-bold text-navy">{item.title}</h2>
              <p className="mt-3 text-[14px] text-body">{item.summary}</p>
              <Link href={`/member/news/${item.slug}`} className="mt-4 inline-flex text-[14px] font-semibold text-royal">Read more</Link>
            </li>
          ))}
        </ul>
      ) : <p className="mt-8 text-[14px] text-body">No published news.</p>}
    </main>
  );
}
