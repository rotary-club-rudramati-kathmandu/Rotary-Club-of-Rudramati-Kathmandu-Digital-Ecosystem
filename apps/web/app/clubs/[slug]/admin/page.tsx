import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { getClubAccess } from "@/lib/club-access";
import { getClubAdminData } from "./actions";

export const metadata: Metadata = {
  title: "Club administration",
  robots: { index: false, follow: false },
};

export const instant = false;

export default async function ClubAdminPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  await connection();
  const access = await getClubAccess(slug);

  if (access.kind === "unauthenticated") {
    redirect("/login");
  }
  if (access.kind !== "club-admin") {
    redirect("/access-denied");
  }

  const adminData = await getClubAdminData(slug);

  return (
    <main id="main" className="shell max-w-5xl py-12 lg:py-16">
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4 mb-8">
        <div>
          <p className="eyebrow">Club administration</p>
          <h1 className="mt-5 text-[1.75rem] font-bold text-navy">
            Manage {adminData.club.name}
          </h1>
          <p className="mt-3 text-[15px] leading-relaxed text-body">
            Club-scoped membership administration.
          </p>
        </div>
        <Link
          href={`/clubs/${slug}`}
          className="inline-flex min-h-11 items-center rounded-[4px] bg-royal px-4 text-[14px] font-semibold text-white hover:bg-royal-dark"
        >
          Back to dashboard
        </Link>
      </div>

      <section className="rounded-card border border-line bg-white p-6 shadow-card sm:p-8">
        <p className="eyebrow">Club members</p>
        <h2 className="mt-5 text-[20px] font-bold text-navy">
          Membership ({adminData.memberships.length})
        </h2>
        <table className="w-full text-left border-collapse mt-6">
          <thead>
            <tr className="border-b border-line">
              <th className="pb-3 text-[13px] font-semibold text-muted uppercase">Name</th>
              <th className="pb-3 text-[13px] font-semibold text-muted uppercase">Email</th>
              <th className="pb-3 text-[13px] font-semibold text-muted uppercase">Club role</th>
              <th className="pb-3 text-[13px] font-semibold text-muted uppercase">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {adminData.memberships.map((m) => (
              <tr key={m.id} className="hover:bg-surface">
                <td className="py-4 text-[14px] text-body">
                  {m.profile?.display_name ?? "Member"}
                </td>
                <td className="py-4 text-[14px] text-body">{m.profile?.email}</td>
                <td className="py-4">
                  <span className="inline-flex items-center rounded-[4px] bg-surface px-2.5 py-0.5 text-[12px] font-semibold text-navy">
                    {m.role}
                  </span>
                </td>
                <td className="py-4">
                  <span className="inline-flex items-center rounded-[4px] bg-surface px-2.5 py-0.5 text-[12px] font-semibold text-success">
                    {m.status}
                  </span>
                </td>
              </tr>
            ))}
            {!adminData.memberships.length && (
              <tr>
                <td colSpan={4} className="py-8 text-center text-[14px] text-muted">
                  No members found.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </section>
    </main>
  );
}
