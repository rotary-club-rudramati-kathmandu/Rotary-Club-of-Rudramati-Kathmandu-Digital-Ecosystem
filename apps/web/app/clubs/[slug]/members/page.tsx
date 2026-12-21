import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { getClubAccess } from "@/lib/club-access";
import { AdminStatusBadge } from "@/components/admin/admin-status-badge";

export const metadata: Metadata = {
  title: "Member directory",
  robots: { index: false, follow: false },
};

export const instant = false;

export default async function ClubMembersPage({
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
  if (access.kind === "no-access") {
    redirect("/access-denied");
  }

  return await ClubMembersContent(access);
}

async function ClubMembersContent(access: {
  kind: string;
  club: { id: string; name: string; slug: string };
}) {
  const supabase = await (await import("@/lib/supabase/server")).createSupabaseServerClient();

  const { data: memberships, error } = await supabase
    .from("club_memberships")
    .select("id,user_id,role,status,created_at")
    .eq("club_id", access.club.id)
    .eq("status", "active")
    .order("created_at", { ascending: true });

  if (error) {
    throw new Error("Unable to load club membership.");
  }

  if (!memberships?.length) {
    return (
      <main id="main" className="shell max-w-5xl py-12 lg:py-16">
        <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4 mb-8">
          <div>
            <p className="eyebrow">Member directory</p>
            <h1 className="mt-5 text-[1.75rem] font-bold text-navy">
              Members
            </h1>
            <p className="mt-3 text-[15px] leading-relaxed text-body">
              Active members of {access.club.name}.
            </p>
          </div>
          <Link
            href={`/clubs/${access.club.slug}`}
            className="inline-flex min-h-11 items-center rounded-[4px] bg-royal px-4 text-[14px] font-semibold text-white hover:bg-royal-dark"
          >
            Back to dashboard
          </Link>
        </div>
        <section className="rounded-card border border-line bg-white p-12 shadow-card text-center">
          <p className="text-[15px] text-body">No active members.</p>
        </section>
      </main>
    );
  }

  // Fetch user profiles for each membership
  const userIds = memberships.map((m) => m.user_id);
  const { data: profiles, error: profileError } = await supabase
    .from("member_profiles")
    .select("id,email,display_name,role,status")
    .in("id", userIds);

  if (profileError) {
    throw new Error("Unable to load member profiles.");
  }

  const profileById = new Map(
    (profiles ?? []).map((p) => [p.id, p]),
  );

  return (
    <main id="main" className="shell max-w-5xl py-12 lg:py-16">
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4 mb-8">
        <div>
          <p className="eyebrow">Member directory</p>
          <h1 className="mt-5 text-[1.75rem] font-bold text-navy">
            Members
          </h1>
          <p className="mt-3 text-[15px] leading-relaxed text-body">
            {memberships.length} active member{memberships.length !== 1 ? "s" : ""} in {access.club.name}.
          </p>
        </div>
        <Link
          href={`/clubs/${access.club.slug}`}
          className="inline-flex min-h-11 items-center rounded-[4px] bg-royal px-4 text-[14px] font-semibold text-white hover:bg-royal-dark"
        >
          Back to dashboard
        </Link>
      </div>

      <section className="rounded-card border border-line bg-white p-6 shadow-card sm:p-8">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="border-b border-line">
              <th className="pb-3 text-[13px] font-semibold text-muted uppercase">Name</th>
                <th className="pb-3 text-[13px] font-semibold text-muted uppercase" scope="col">
                  Role
                </th>
              <th className="pb-3 text-[13px] font-semibold text-muted uppercase">Joined</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {memberships.map((membership) => {
              const profile = profileById.get(membership.user_id);
              return (
                <tr key={membership.id} className="hover:bg-surface">
                  <td className="py-4 text-[14px] text-body">
                    {profile?.display_name ?? "Member"}
                  </td>
                  <td className="py-4">
                    <AdminStatusBadge
                      tone={membership.role === "admin" ? "positive" : "neutral"}
                    >
                      {membership.role}
                    </AdminStatusBadge>
                  </td>
                  <td className="py-4 text-[14px] text-muted">
                    {new Date(membership.created_at).toLocaleDateString()}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </section>
    </main>
  );
}
