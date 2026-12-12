import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { LoginForm } from "@/components/auth/login-form";

export const metadata: Metadata = {
  title: "Member sign in",
  description: "Secure sign in for approved members of the club.",
  robots: { index: false, follow: false },
};

type LoginPageProps = {
  searchParams: Promise<{ passwordUpdated?: string }>;
};

export default function LoginPage({ searchParams }: LoginPageProps) {
  return (
    <Suspense
      fallback={
        <main id="main" className="shell max-w-3xl py-12 lg:py-16">
          <p role="status" className="text-[15px] text-body">
            Preparing sign in…
          </p>
        </main>
      }
    >
      <LoginContent searchParams={searchParams} />
    </Suspense>
  );
}

async function LoginContent({ searchParams }: LoginPageProps) {
  const query = await searchParams;

  return (
    <main id="main" className="shell max-w-3xl py-12 lg:py-16">
      <section className="rounded-card border border-line bg-white p-6 shadow-card sm:p-8">
        <p className="eyebrow">Member access</p>
        <h1 className="section-title mt-5 text-[1.75rem]">
          Sign in to your account
        </h1>
        <p className="mt-4 max-w-xl text-[15px] leading-relaxed text-body">
          Member accounts are created by invitation and activated after
          administrator approval. Public self-registration is not available.
        </p>
        <LoginForm passwordUpdated={query.passwordUpdated === "1"} />
        <p className="mt-6 border-t border-line pt-5 text-[14px] text-body">
          Need an invitation?{" "}
          <Link
            href="/membership"
            className="font-semibold text-royal underline-offset-4 hover:underline"
          >
            Contact the club
          </Link>
          .
        </p>
      </section>
    </main>
  );
}
