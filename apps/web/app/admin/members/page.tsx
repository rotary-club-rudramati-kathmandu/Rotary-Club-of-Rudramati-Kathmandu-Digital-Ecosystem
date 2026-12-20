import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import {
  AdminInvitationForm,
  InvitationActions,
  MemberAdministrativeActions,
  MembershipReviewActions,
  ReinviteMemberForm,
} from "@/components/admin/membership-actions";
import { LogoutForm } from "@/components/auth/logout-form";
import {
  membershipInvitationListSchema,
  memberProfileListSchema,
} from "@rotary/shared";
import { getMembershipAccess } from "@/lib/membership";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export const metadata: Metadata = {
  title: "Membership administration",
  robots: { index: false, follow: false },
};

function formatDate(value: string) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return "Date unavailable";
  }

  return new Intl.DateTimeFormat("en-NP", {
    dateStyle: "medium",
    timeZone: "Asia/Kathmandu",
  }).format(date);
}

export default function AdminMembersPage() {
  return (
    <Suspense
      fallback={
        <main id="main" className="shell max-w-6xl py-12 lg:py-16">
          <p role="status" className="text-[15px] text-body">
            Loading membership administration…
          </p>
        </main>
      }
    >
      <AdminMembersContent />
    </Suspense>
  );
}

async function AdminMembersContent() {
  await connection();
  const access = await getMembershipAccess();

  if (access.kind === "unauthenticated") {
    redirect("/login");
  }
  if (access.kind === "pending") {
    redirect("/pending-approval");
  }
  if (access.kind === "rejected" || access.kind === "revoked") {
    redirect("/membership-unavailable");
  }
  if (
    access.kind !== "active" ||
    (access.profile.role !== "admin" &&
      access.profile.role !== "super_admin")
  ) {
    redirect("/access-denied");
  }

  const supabase = await createSupabaseServerClient();
  const [profilesResult, invitationsResult] = await Promise.all([
    supabase
      .from("member_profiles")
      .select(
        "id,email,display_name,role,status,created_at,updated_at,approved_at",
      )
      .order("created_at", { ascending: false })
      .range(0, 99),
    supabase
      .from("membership_invitations")
      .select(
        "id,email,status,delivery_status,expires_at,created_at,delivered_at",
      )
      .order("created_at", { ascending: false })
      .range(0, 99),
  ]);

  if (profilesResult.error || invitationsResult.error) {
    throw new Error("Unable to load membership administration data.");
  }

  const profiles = memberProfileListSchema.safeParse(profilesResult.data);
  const invitations = membershipInvitationListSchema.safeParse(
    invitationsResult.data,
  );

  if (!profiles.success || !invitations.success) {
    throw new Error("Membership administration data has an invalid shape.");
  }

  const pendingProfiles = profiles.data.filter(
    (profile) => profile.status === "pending",
  );
  const activeProfiles = profiles.data.filter(
    (profile) => profile.status === "active",
  );
  const otherProfiles = profiles.data.filter(
    (profile) => profile.status === "rejected" || profile.status === "revoked",
  );

  return (
    <main id="main" className="shell max-w-6xl py-12 lg:py-16">
      <div className="flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="eyebrow">Membership administration</p>
          <h1 className="section-title mt-5 text-[1.75rem]">
            Member access and invitations
          </h1>
          <p className="mt-3 max-w-2xl text-[15px] leading-relaxed text-body">
            Review invited members, make approval decisions, and manage roles.
            All decisions are checked again by PostgreSQL before they are saved.
          </p>
        </div>
        <LogoutForm />
      </div>

      <section className="mt-9 rounded-card border border-line bg-paper p-6 sm:p-8">
        <p className="eyebrow">Invite-only membership</p>
        <h2 className="mt-5 text-[20px] font-bold text-navy">
          Invite a new member
        </h2>
        <p className="mt-2 text-[14px] leading-relaxed text-body">
          Invitations expire after seven days. The account remains pending
          until an administrator approves it.
        </p>
        <AdminInvitationForm />
      </section>

      <section className="mt-10">
        <div className="flex items-end justify-between gap-4">
          <div>
            <p className="eyebrow">Awaiting decision</p>
            <h2 className="mt-5 text-[22px] font-bold text-navy">
              Pending memberships
            </h2>
          </div>
          <span className="text-[13px] text-muted">
            {pendingProfiles.length} pending
          </span>
        </div>
        {pendingProfiles.length === 0 ? (
          <p className="mt-5 rounded-card border border-line bg-white p-5 text-[14px] text-body">
            There are no memberships awaiting review.
          </p>
        ) : (
          <ul className="mt-5 grid gap-4 md:grid-cols-2">
            {pendingProfiles.map((member) => (
              <li
                key={member.id}
                className="rounded-card border border-line bg-white p-5 shadow-card"
              >
                <h3 className="text-[16px] font-bold text-navy">
                  {member.display_name}
                </h3>
                <p className="mt-1 break-all text-[14px] text-body">
                  {member.email}
                </p>
                <p className="mt-3 text-[12px] text-muted">
                  Registered {formatDate(member.created_at)}
                </p>
                <MembershipReviewActions member={member} />
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="mt-10">
        <p className="eyebrow">Invitation delivery</p>
        <h2 className="mt-5 text-[22px] font-bold text-navy">
          Recent invitations
        </h2>
        {invitations.data.length === 0 ? (
          <p className="mt-5 rounded-card border border-line bg-white p-5 text-[14px] text-body">
            No invitations have been created.
          </p>
        ) : (
          <ul className="mt-5 grid gap-3">
            {invitations.data.map((invitation) => (
              <li
                key={invitation.id}
                className="rounded-card border border-line bg-white p-5"
              >
                <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <p className="break-all text-[14px] font-semibold text-navy">
                      {invitation.email}
                    </p>
                    <p className="mt-1 text-[12px] text-muted">
                      {invitation.status} · email {invitation.delivery_status} ·
                      expires {formatDate(invitation.expires_at)}
                    </p>
                  </div>
                  <InvitationActions invitation={invitation} />
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="mt-10">
        <p className="eyebrow">Active access</p>
        <h2 className="mt-5 text-[22px] font-bold text-navy">
          Approved members
        </h2>
        {activeProfiles.length === 0 ? (
          <p className="mt-5 rounded-card border border-line bg-white p-5 text-[14px] text-body">
            No active member profiles are available.
          </p>
        ) : (
          <ul className="mt-5 grid gap-3">
            {activeProfiles.map((member) => (
              <li
                key={member.id}
                className="rounded-card border border-line bg-white p-5"
              >
                <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <p className="text-[14px] font-semibold text-navy">
                      {member.display_name}
                    </p>
                    <p className="mt-1 break-all text-[13px] text-body">
                      {member.email}
                    </p>
                    <p className="mt-1 text-[12px] text-muted">
                      {member.role.replace("_", " ")}
                    </p>
                  </div>
                  <MemberAdministrativeActions
                    member={member}
                    isSuperAdmin={access.profile.role === "super_admin"}
                  />
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      {otherProfiles.length > 0 ? (
        <section className="mt-10">
          <p className="eyebrow">Inactive access</p>
          <h2 className="mt-5 text-[22px] font-bold text-navy">
            Rejected or revoked
          </h2>
          <ul className="mt-5 grid gap-3">
            {otherProfiles.map((member) => (
              <li
                key={member.id}
                className="rounded-card border border-line bg-white p-5"
              >
                <p className="text-[14px] font-semibold text-navy">
                  {member.display_name}
                </p>
                <p className="mt-1 break-all text-[13px] text-body">
                  {member.email}
                </p>
                <p className="mt-1 text-[12px] capitalize text-muted">
                  {member.status}
                </p>
                <ReinviteMemberForm email={member.email} />
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      <p className="mt-10 text-[14px]">
        <Link
          href="/member"
          className="font-semibold text-royal underline-offset-4 hover:underline"
        >
          Return to member area
        </Link>
      </p>
    </main>
  );
}
