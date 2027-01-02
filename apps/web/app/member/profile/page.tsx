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

export default async function MemberProfilePage() {
  await connection();
  return await MemberProfileContent();
}

async function MemberProfileContent() {
  await connection();
  const access = await getMembershipAccess();

  if (access.kind === "unauthenticated") {
    redirect("/login?next=/member/profile");
  }
  if (access.kind === "pending") {
    redirect("/pending-approval");
  }
  if (access.kind === "rejected" || access.kind === "revoked") {
    redirect("/membership-unavailable");
  }
  if (access.kind === "profile-missing") {
    redirect("/access-denied");
  }

  return (
    <main id="main" className="shell max-w-4xl py-12 lg:py-16">
      <div className="flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="eyebrow">Member account</p>
          <h1 className="section-title mt-5 text-[1.75rem]">Profile settings</h1>
          <p className="mt-3 text-[15px] leading-relaxed text-body">
            Update your account details. Your membership access and role are managed by club administrators.
          </p>
        </div>
        <LogoutForm />
      </div>

      <section className="mt-9 rounded-card border border-line bg-white p-6 shadow-card sm:p-8">
        <p className="eyebrow">Profile</p>
        <h2 className="mt-5 text-[20px] font-bold text-navy">Your account details</h2>
        <p className="mt-3 break-all text-[14px] text-body">
          Verified email: <strong>{access.profile.email}</strong>
        </p>
        <MemberProfileForm displayName={access.profile.display_name} />
        <p className="mt-6 border-t border-line pt-5">
          <Link href="/member" className="text-[14px] font-semibold text-royal underline-offset-4 hover:underline">
            Back to member dashboard
          </Link>
        </p>
      </section>
    </main>
  );
}
