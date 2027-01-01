import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { getMembershipAccess } from "@/lib/membership";
import { getMemberAnnouncements } from "@/lib/content";

export const metadata: Metadata = { title: "Member announcements", robots: { index: false, follow: false } };
export const instant = false;

export default async function MemberAnnouncementsPage() {
  await connection();
  const access = await getMembershipAccess();
  if (access.kind === "unauthenticated") redirect("/login");
  if (access.kind === "pending") redirect("/pending-approval");
  if (access.kind === "rejected" || access.kind === "revoked") redirect("/membership-unavailable");
  if (access.kind === "profile-missing") redirect("/access-denied");
  const announcements = await getMemberAnnouncements();
  return (
    <main id="main" className="shell max-w-5xl py-12 lg:py-16">
      <p className="eyebrow">Announcements</p>
      <h1 className="mt-5 text-[1.75rem] font-bold text-navy">Club announcements</h1>
      {announcements.length ? (
        <ul className="mt-8 space-y-4">
          {announcements.map((item) => (
            <li key={item.id} className="rounded-card border border-line bg-white p-6 shadow-card">
              <h2 className="text-[18px] font-bold text-navy">{item.title}</h2>
              <div className="mt-3 whitespace-pre-line text-[15px] text-body">{item.body}</div>
            </li>
          ))}
        </ul>
      ) : <p className="mt-8 text-[14px] text-body">No announcements.</p>}
    </main>
  );
}
