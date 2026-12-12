import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Access denied",
  robots: { index: false, follow: false },
};

export default function AccessDeniedPage() {
  return (
    <main id="main" className="shell max-w-3xl py-12 lg:py-16">
      <section className="rounded-card border border-line bg-white p-6 shadow-card sm:p-8">
        <p className="eyebrow">Member access</p>
        <h1 className="section-title mt-5 text-[1.75rem]">
          This area is not available to your account
        </h1>
        <p className="mt-4 text-[15px] leading-relaxed text-body">
          Protected member features require an approved club membership. Member
          registration is invitation-only.
        </p>
        <div className="mt-6 flex flex-wrap gap-3">
          <Link
            href="/membership"
            className="inline-flex min-h-11 items-center rounded-[4px] bg-royal px-5 text-[14px] font-semibold text-white hover:bg-royal-dark"
          >
            Membership information
          </Link>
          <Link
            href="/"
            className="inline-flex min-h-11 items-center rounded-[4px] border border-line-strong px-5 text-[14px] font-semibold text-navy hover:border-navy"
          >
            Return to public website
          </Link>
        </div>
      </section>
    </main>
  );
}
