import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { connection } from "next/server";
import { getMembershipAccess } from "@/lib/membership";
import { getMemberEventBySlug, formatClubDateTime } from "@/lib/content";

export const metadata: Metadata = { title: "Member event", robots: { index: false, follow: false } };
export const instant = false;

export default async function MemberEventPage({ params }: { params: Promise<{ slug: string }> }) {
  await connection();
  const { slug } = await params;
  const access = await getMembershipAccess();
  if (access.kind === "unauthenticated") redirect("/login");
  if (access.kind === "pending") redirect("/pending-approval");
  if (access.kind === "rejected" || access.kind === "revoked") redirect("/membership-unavailable");
  if (access.kind === "profile-missing") redirect("/access-denied");
  const event = await getMemberEventBySlug(slug);
  if (!event) notFound();
  return (
    <main id="main" className="shell max-w-3xl py-12 lg:py-16">
      <p className="eyebrow">Event</p>
      <h1 className="mt-5 text-[1.75rem] font-bold text-navy">{event.title}</h1>
      <p className="mt-3 text-[14px] text-body">{formatClubDateTime(event.starts_at)}{event.ends_at ? ` – ${formatClubDateTime(event.ends_at)}` : ""}</p>
      {event.location ? <p className="mt-1 text-[14px] text-body">{event.location}</p> : null}
      <div className="mt-8 whitespace-pre-line text-[16px] leading-[1.75] text-body">{event.description}</div>
      <p className="mt-10"><Link href="/member/events" className="font-semibold text-royal">← All events</Link></p>
    </main>
  );
}
