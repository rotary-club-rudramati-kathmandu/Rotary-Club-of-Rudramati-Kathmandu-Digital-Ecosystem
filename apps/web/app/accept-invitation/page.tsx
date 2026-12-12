import type { Metadata } from "next";
import Link from "next/link";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { invitationValidationStateSchema } from "@rotary/shared";
import { InvitationAcceptanceForm } from "@/components/auth/invitation-form";
import { INVITATION_COOKIE_NAME } from "@/lib/invitation-cookie";
import { hashInvitationToken } from "@/lib/invitation-token";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export const metadata: Metadata = {
  title: "Accept member invitation",
  robots: { index: false, follow: false },
};

export default function AcceptInvitationPage() {
  return (
    <Suspense
      fallback={
        <main id="main" className="shell max-w-3xl py-12 lg:py-16">
          <p role="status" className="text-[15px] text-body">
            Checking your invitation…
          </p>
        </main>
      }
    >
      <AcceptInvitationContent />
    </Suspense>
  );
}

async function AcceptInvitationContent() {
  await connection();
  const supabase = await createSupabaseServerClient();
  const { data: userData, error: userError } = await supabase.auth.getUser();

  if (userError || !userData.user) {
    redirect("/login");
  }

  if (!userData.user.email_confirmed_at) {
    return (
      <main id="main" className="shell max-w-3xl py-12 lg:py-16">
        <section className="rounded-card border border-line bg-white p-6 shadow-card sm:p-8">
          <p className="eyebrow">Email verification</p>
          <h1 className="section-title mt-5 text-[1.75rem]">
            Verify your invited email
          </h1>
          <p className="mt-4 text-[15px] leading-relaxed text-body">
            Complete the verification link sent to your invited email address
            before setting up your account.
          </p>
        </section>
      </main>
    );
  }

  const token = (await cookies()).get(INVITATION_COOKIE_NAME)?.value;
  const { data: invitationState, error } = token
    ? await supabase.rpc("validate_membership_invitation", {
        p_token_hash: hashInvitationToken(token),
      })
    : { data: "invalid", error: null };

  if (error) {
    throw new Error("Unable to validate this membership invitation.");
  }

  const state = invitationValidationStateSchema.safeParse(invitationState);
  if (!state.success || state.data !== "valid") {
    const message =
      state.success && state.data === "expired"
        ? "This invitation has expired. Ask the club administrator to issue a new one."
        : state.success && state.data === "revoked"
          ? "This invitation was revoked. Contact the club if you still need access."
          : state.success && state.data === "used"
            ? "This invitation has already been used."
            : "This invitation is invalid or unavailable. Ask the club to confirm its status.";

    return (
      <main id="main" className="shell max-w-3xl py-12 lg:py-16">
        <section className="rounded-card border border-line bg-white p-6 shadow-card sm:p-8">
          <p className="eyebrow">Invitation status</p>
          <h1 className="section-title mt-5 text-[1.75rem]">
            Invitation unavailable
          </h1>
          <p className="mt-4 text-[15px] leading-relaxed text-body">{message}</p>
          <p className="mt-6 text-[14px]">
            <Link
              href="/contact"
              className="font-semibold text-royal underline-offset-4 hover:underline"
            >
              Contact the club
            </Link>
          </p>
        </section>
      </main>
    );
  }

  return (
    <main id="main" className="shell max-w-3xl py-12 lg:py-16">
      <section className="rounded-card border border-line bg-white p-6 shadow-card sm:p-8">
        <p className="eyebrow">Member invitation</p>
        <h1 className="section-title mt-5 text-[1.75rem]">
          Complete your account
        </h1>
        <p className="mt-4 text-[15px] leading-relaxed text-body">
          Invitation for <strong>{userData.user.email}</strong>. After you
          complete registration, an administrator must approve your membership
          before protected member features are available.
        </p>
        <InvitationAcceptanceForm />
      </section>
    </main>
  );
}
