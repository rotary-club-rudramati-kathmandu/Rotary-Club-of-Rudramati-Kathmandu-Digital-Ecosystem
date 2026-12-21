import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { getMembershipAccess } from "@/lib/membership";
import { getMemberDirectory } from "@/lib/content";

export const metadata: Metadata = { title: "Member directory", robots: { index: false, follow: false } };
export const instant = false;

export default async function MemberDirectoryPage() {
  await connection();
  const access = await getMembershipAccess();
  if (access.kind === "unauthenticated") redirect("/login");
  if (access.kind === "pending") redirect("/pending-approval");
  if (access.kind === "rejected" || access.kind === "revoked") redirect("/membership-unavailable");
  if (access.kind === "profile-missing") redirect("/access-denied");
  const members = await getMemberDirectory();
  return (
    <main id="main" className="shell max-w-5xl py-12 lg:py-16">
      <p className="eyebrow">Directory</p>
      <h1 className="mt-5 text-[1.75rem] font-bold text-navy">Member directory</h1>
      <p className="mt-3 text-[14px] text-body">Only approved member names and roles are shown.</p>
      {members.length ? (
        <ul className="mt-8 divide-y divide-line rounded-card border border-line bg-white">
          {members.map((member) => (
            <li key={member.display_name + (member.approved_at ?? "")} className="flex items-center justify-between px-5 py-4">
              <span className="font-semibold text-navy">{member.display_name}</span>
              <span className="text-[13px] text-muted">{member.role}{member.approved_at ? ` · ${new Date(member.approved_at).toLocaleDateString()}` : ""}</span>
            </li>
          ))}
        </ul>
      ) : <p className="mt-8 text-[14px] text-body">No members available.</p>}
    </main>
  );
}
