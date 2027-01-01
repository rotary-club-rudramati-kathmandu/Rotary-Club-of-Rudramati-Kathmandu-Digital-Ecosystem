import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { getMembershipAccess } from "@/lib/membership";
import {
  getMemberAnnouncements,
  getMemberEvents,
  getMemberNews,
  getMemberProjects,
  splitEventsByTime,
} from "@/lib/content";

export const metadata: Metadata = {
  title: "Member dashboard",
  robots: { index: false, follow: false },
};

export const instant = false;

const roleLabels = {
  member: "Member",
  admin: "Administrator",
  super_admin: "Super Admin",
} as const;

export default async function MemberDashboardPage() {
  await connection();
  return await MemberDashboardContent();
}

async function MemberDashboardContent() {
  const access = await getMembershipAccess();

  if (access.kind === "unauthenticated") redirect("/login");
  if (access.kind === "pending") redirect("/pending-approval");
  if (access.kind === "rejected" || access.kind === "revoked")
    redirect("/membership-unavailable");
  if (access.kind === "profile-missing") redirect("/access-denied");

  const [news, announcements, events, projects] = await Promise.all([
    getMemberNews(),
    getMemberAnnouncements(),
    getMemberEvents(),
    getMemberProjects(),
  ]);
  const { upcoming } = splitEventsByTime(events);

  return (
    <main id="main" className="shell max-w-5xl py-12 lg:py-16">
      <div className="flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="eyebrow">Member area</p>
          <h1 className="section-title mt-5 text-[1.75rem]">
            Welcome, {access.profile.display_name}
          </h1>
          <p className="mt-3 text-[15px] leading-relaxed text-body">
            This account has the {roleLabels[access.profile.role]} role.
          </p>
        </div>
        <div className="flex flex-wrap gap-3">
          <Link
            href="/member/profile"
            className="inline-flex min-h-11 items-center rounded-[4px] bg-royal px-5 text-[14px] font-semibold text-white hover:bg-royal-dark"
          >
            Edit profile
          </Link>
          {access.profile.role === "admin" ||
          access.profile.role === "super_admin" ? (
            <Link
              href="/admin"
              className="inline-flex min-h-11 items-center rounded-[4px] border border-line bg-white px-5 text-[14px] font-semibold text-navy hover:bg-surface"
            >
              Administration
            </Link>
          ) : null}
        </div>
      </div>

      <section className="mt-9 grid gap-6 lg:grid-cols-2">
        <article className="rounded-card border border-line bg-white p-6 shadow-card sm:p-8">
          <p className="eyebrow">Latest news</p>
          <h2 className="mt-5 text-[20px] font-bold text-navy">News</h2>
          {news.length ? (
            <ul className="mt-4 space-y-3">
              {news.slice(0, 5).map((item) => (
                <li key={item.id}>
                  <Link
                    href={`/member/news/${item.slug}`}
                    className="font-semibold text-navy hover:text-royal"
                  >
                    {item.title}
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-4 text-[14px] text-body">No published news.</p>
          )}
          <Link
            href="/member/news"
            className="mt-5 inline-flex text-[14px] font-semibold text-royal"
          >
            All news
          </Link>
        </article>

        <article className="rounded-card border border-line bg-white p-6 shadow-card sm:p-8">
          <p className="eyebrow">Announcements</p>
          <h2 className="mt-5 text-[20px] font-bold text-navy">
            Club announcements
          </h2>
          {announcements.length ? (
            <ul className="mt-4 space-y-3">
              {announcements.slice(0, 5).map((item) => (
                <li key={item.id}>
                  <p className="font-semibold text-navy">{item.title}</p>
                  <p className="text-[14px] text-body">{item.body}</p>
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-4 text-[14px] text-body">No announcements.</p>
          )}
          <Link
            href="/member/announcements"
            className="mt-5 inline-flex text-[14px] font-semibold text-royal"
          >
            All announcements
          </Link>
        </article>

        <article className="rounded-card border border-line bg-white p-6 shadow-card sm:p-8">
          <p className="eyebrow">Events</p>
          <h2 className="mt-5 text-[20px] font-bold text-navy">
            Upcoming events
          </h2>
          {upcoming.length ? (
            <ul className="mt-4 space-y-3">
              {upcoming.slice(0, 5).map((item) => (
                <li key={item.id}>
                  <Link
                    href={`/member/events/${item.slug}`}
                    className="font-semibold text-navy hover:text-royal"
                  >
                    {item.title}
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-4 text-[14px] text-body">No upcoming events.</p>
          )}
          <Link
            href="/member/events"
            className="mt-5 inline-flex text-[14px] font-semibold text-royal"
          >
            All events
          </Link>
        </article>

        <article className="rounded-card border border-line bg-white p-6 shadow-card sm:p-8">
          <p className="eyebrow">Projects</p>
          <h2 className="mt-5 text-[20px] font-bold text-navy">
            Published projects
          </h2>
          {projects.length ? (
            <ul className="mt-4 space-y-3">
              {projects.slice(0, 5).map((item) => (
                <li key={item.id}>
                  <Link
                    href={`/member/projects/${item.slug}`}
                    className="font-semibold text-navy hover:text-royal"
                  >
                    {item.title}
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-4 text-[14px] text-body">No published projects.</p>
          )}
          <Link
            href="/member/projects"
            className="mt-5 inline-flex text-[14px] font-semibold text-royal"
          >
            All projects
          </Link>
        </article>
      </section>

      <section className="mt-6">
        <Link
          href="/member/directory"
          className="inline-flex min-h-11 items-center rounded-[4px] border border-line bg-white px-5 text-[14px] font-semibold text-navy hover:bg-surface"
        >
          Member directory
        </Link>
      </section>
    </main>
  );
}
