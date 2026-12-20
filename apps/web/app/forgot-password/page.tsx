import type { Metadata } from "next";
import Link from "next/link";
import { PasswordRecoveryRequestForm } from "@/components/auth/password-recovery-form";

export const metadata: Metadata = {
  title: "Recover account access",
  robots: { index: false, follow: false },
};

export default function ForgotPasswordPage() {
  return (
    <main id="main" className="shell max-w-3xl py-12 lg:py-16">
      <section className="rounded-card border border-line bg-white p-6 shadow-card sm:p-8">
        <p className="eyebrow">Account recovery</p>
        <h1 className="section-title mt-5 text-[1.75rem]">
          Request a recovery link
        </h1>
        <p className="mt-4 max-w-xl text-[15px] leading-relaxed text-body">
          Enter the email address associated with your member account. For
          privacy, the response does not reveal whether an account exists.
        </p>
        <PasswordRecoveryRequestForm />
        <p className="mt-6 text-[14px] text-body">
          <Link
            href="/login"
            className="font-semibold text-royal underline-offset-4 hover:underline"
          >
            Return to sign in
          </Link>
        </p>
      </section>
    </main>
  );
}
