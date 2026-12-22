import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { getMembershipAccess } from "@/lib/membership";
import { getMemberEvents, splitEventsByTime, formatClubDateTime } from "@/lib/content";

export const metadata: Metadata = { title: "Member events", robots: { index: false, follow: false } };
export const instant = false;

export default async function MemberEventsPage() {
  await connection();
  const access = await getMembershipAccess();
  if (access.kind === "unauthenticated") redirect("/login");
  if (access.kind === "pending") redirect("/pending-approval");
  if (access.kind === "rejected" || access.kind === "revoked") redirect("/membership-unavailable");
  if (access.kind === "profile-missing") redirect("/access-denied");
  const events = await getMemberEvents();
  const { upcoming, past } = splitEventsByTime(events);
  return (
    <main id="main" className="shell max-w-5xl py-12 lg:py-16">
      <p className="eyebrow">Member events</p>
      <h1 className="mt-5 text-[1.75rem] font-bold text-navy">Events & calendar</h1>
      <section className="mt-8">
        <h2 className="text-[20px] font-bold text-navy">Upcoming</h2>
        {upcoming.length ? (
          <ul className="mt-4 space-y-3">
            {upcoming.map((item) => (
              <li key={item.id} className="rounded-card border border-line bg-white p-4">
                <Link href={`/member/events/${item.slug}`} className="font-semibold text-navy hover:text-royal">{item.title}</Link>
                <p className="text-[14px] text-body">{formatClubDateTime(item.starts_at)}</p>
              </li>
            ))}
          </ul>
        ) : <p className="mt-4 text-[14px] text-body">No upcoming events.</p>}
      </section>
      <section className="mt-8">
        <h2 className="text-[20px] font-bold text-navy">Past</h2>
        {past.length ? (
          <ul className="mt-4 space-y-3">
            {past.map((item) => (
              <li key={item.id} className="rounded-card border border-line bg-white p-4">
                <Link href={`/member/events/${item.slug}`} className="font-semibold text-navy hover:text-royal">{item.title}</Link>
                <p className="text-[14px] text-body">{formatClubDateTime(item.starts_at)}</p>
              </li>
            ))}
          </ul>
        ) : <p className="mt-4 text-[14px] text-body">No past events.</p>}
      </section>
    </main>
  );
}
