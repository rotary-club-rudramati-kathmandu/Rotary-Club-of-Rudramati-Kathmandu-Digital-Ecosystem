import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { LogoutForm } from "@/components/auth/logout-form";
import { getMembershipAccess } from "@/lib/membership";

export const metadata: Metadata = {
  title: "Membership pending approval",
  robots: { index: false, follow: false },
};

export default function PendingApprovalPage() {
  return (
    <Suspense
      fallback={
        <main id="main" className="shell max-w-3xl py-12 lg:py-16">
          <p role="status" className="text-[15px] text-body">
            Checking membership status…
          </p>
        </main>
      }
    >
      <PendingApprovalContent />
    </Suspense>
  );
}

async function PendingApprovalContent() {
  await connection();
  const access = await getMembershipAccess();

  if (access.kind === "unauthenticated") {
    redirect("/login");
  }
  if (access.kind === "active") {
    redirect("/member");
  }
  if (access.kind === "rejected" || access.kind === "revoked") {
    redirect("/membership-unavailable");
  }
  if (access.kind === "profile-missing") {
    redirect("/access-denied");
  }

  return (
    <main id="main" className="shell max-w-3xl py-12 lg:py-16">
      <section className="rounded-card border border-line bg-white p-6 shadow-card sm:p-8">
        <p className="eyebrow">Membership review</p>
        <h1 className="section-title mt-5 text-[1.75rem]">
          Your membership is pending
        </h1>
        <p className="mt-4 text-[15px] leading-relaxed text-body">
          Your invited account is registered, but a club administrator must
          review and approve membership before protected member access is
          available.
        </p>
        <p className="mt-5 text-[14px] leading-relaxed text-muted">
          You can sign in later to check your status. For questions, contact
          the club directly.
        </p>
        <div className="mt-6 flex flex-wrap gap-3">
          <Link
            href="/contact"
            className="inline-flex min-h-11 items-center rounded-[4px] bg-royal px-5 text-[14px] font-semibold text-white hover:bg-royal-dark"
          >
            Contact the club
          </Link>
          <LogoutForm />
        </div>
      </section>
    </main>
  );
}
