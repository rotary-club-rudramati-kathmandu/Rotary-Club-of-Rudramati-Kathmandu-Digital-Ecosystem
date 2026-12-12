import type { Metadata } from "next";
import { connection } from "next/server";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { PasswordRecoveryForm } from "@/components/auth/password-recovery-form";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export const metadata: Metadata = {
  title: "Choose a new password",
  robots: { index: false, follow: false },
};

export default function ResetPasswordPage() {
  return (
    <Suspense
      fallback={
        <main id="main" className="shell max-w-3xl py-12 lg:py-16">
          <p role="status" className="text-[15px] text-body">
            Checking your recovery link…
          </p>
        </main>
      }
    >
      <ResetPasswordContent />
    </Suspense>
  );
}

async function ResetPasswordContent() {
  await connection();
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase.auth.getUser();

  if (error || !data.user) {
    redirect("/forgot-password");
  }

  return (
    <main id="main" className="shell max-w-3xl py-12 lg:py-16">
      <section className="rounded-card border border-line bg-white p-6 shadow-card sm:p-8">
        <p className="eyebrow">Account recovery</p>
        <h1 className="section-title mt-5 text-[1.75rem]">
          Set a new password
        </h1>
        <p className="mt-4 max-w-xl text-[15px] leading-relaxed text-body">
          Choose a password with at least 12 characters. Your recovery link is
          valid for a limited time.
        </p>
        <PasswordRecoveryForm />
      </section>
    </main>
  );
}
