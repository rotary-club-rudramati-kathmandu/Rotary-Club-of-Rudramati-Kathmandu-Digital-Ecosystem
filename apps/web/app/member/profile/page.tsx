import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { MemberProfileForm } from "@/components/auth/profile-form";
import { LogoutForm } from "@/components/auth/logout-form";
import { getMembershipAccess } from "@/lib/membership";

export const metadata: Metadata = {
  title: "Member profile",
  robots: { index: false, follow: false },
};

export const instant = false;

const roleLabels = {
  member: "Member",
  admin: "Administrator",
  super_admin: "Super Admin",
} as const;

export default async function MemberProfilePage() {
  await connection();
  return await MemberProfileContent();
}

async function MemberProfileContent() {
  const access = await getMembershipAccess();

  if (access.kind === "unauthenticated") redirect("/login");
  if (access.kind === "pending") redirect("/pending-approval");
  if (access.kind === "rejected" || access.kind === "revoked")
    redirect("/membership-unavailable");
  if (access.kind === "profile-missing") redirect("/access-denied");

  const isAdministrator =
    access.profile.role === "admin" ||
    access.profile.role === "super_admin";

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
        <LogoutForm />
      </div>

      <section className="mt-9 grid gap-6 lg:grid-cols-[minmax(0,1.1fr)_minmax(260px,0.9fr)]">
        <article className="rounded-card border border-line bg-white p-6 shadow-card sm:p-8">
          <p className="eyebrow">Profile</p>
          <h2 className="mt-5 text-[20px] font-bold text-navy">
            Your account details
          </h2>
          <p className="mt-3 break-all text-[14px] text-body">
            Verified email: <strong>{access.profile.email}</strong>
          </p>
          <MemberProfileForm displayName={access.profile.display_name} />
        </article>

        <aside className="rounded-card border border-line bg-paper p-6 sm:p-8">
          <p className="eyebrow">Membership status</p>
          <h2 className="mt-5 text-[20px] font-bold text-navy">Active</h2>
          <p className="mt-3 text-[14px] leading-relaxed text-body">
            Your access is controlled by the club’s membership administrators.
          </p>
          {isAdministrator ? (
            <Link
              href="/admin/members"
              className="mt-5 inline-flex min-h-11 items-center rounded-[4px] bg-royal px-5 text-[14px] font-semibold text-white hover:bg-royal-dark"
            >
              Open membership administration
            </Link>
          ) : null}
          <Link
            href="/member"
            className="mt-5 inline-flex min-h-11 items-center rounded-[4px] border border-line bg-white px-5 text-[14px] font-semibold text-navy hover:bg-surface"
          >
            Back to dashboard
          </Link>
        </aside>
      </section>
    </main>
  );
}
