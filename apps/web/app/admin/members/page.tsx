import type { Metadata } from "next";
import { connection } from "next/server";
import { redirect } from "next/navigation";
import {
  AdminInvitationForm,
  InvitationActions,
  MemberAdministrativeActions,
  MembershipReviewActions,
  ReinviteMemberForm,
} from "@/components/admin/membership-actions";
import { AdminEmptyState } from "@/components/admin/admin-empty-state";
import { AdminSection } from "@/components/admin/admin-section";
import { AdminStatCard } from "@/components/admin/admin-stat-card";
import { AdminStatusBadge } from "@/components/admin/admin-status-badge";
import {
  membershipInvitationListSchema,
  memberProfileListSchema,
} from "@rotary/shared";
import { formatClubDate } from "@/lib/content";
import { getMembershipAccess } from "@/lib/membership";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export const metadata: Metadata = {
  title: "Membership administration",
  robots: { index: false, follow: false },
};

function formatDate(value: string) {
  return formatClubDate(value) || "Date unavailable";
}

export default async function AdminMembersPage() {
  return await AdminMembersContent();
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
  const pendingInvitations = invitations.data.filter(
    (invitation) => invitation.status === "pending",
  );
  const failedDeliveries = invitations.data.filter(
    (invitation) => invitation.delivery_status === "failed",
  );
  const isSuperAdmin = access.profile.role === "super_admin";

  return (
    <main id="main" className="mx-auto w-full max-w-7xl px-4 py-8 lg:px-8 lg:py-10">
      <div className="mb-8 flex flex-col gap-4 xl:flex-row xl:items-end xl:justify-between">
        <div className="max-w-3xl">
          <p className="eyebrow">{isSuperAdmin ? "Super Admin workspace" : "Club Admin workspace"}</p>
          <h1 className="section-title mt-4 text-[1.85rem] sm:text-[2.2rem]">
            Member management
          </h1>
          <p className="section-lede mt-4">
            {isSuperAdmin
              ? "Review memberships, manage invitations, and handle access and role decisions. All changes are validated again by the server and database policies."
              : "Review memberships and manage invitations for the club. Membership decisions are validated by the server and database policies."}
          </p>
        </div>
        <AdminStatusBadge tone={pendingProfiles.length > 0 ? "warning" : "positive"}>
          {pendingProfiles.length > 0
            ? `${pendingProfiles.length} awaiting review`
            : "No pending approvals"}
        </AdminStatusBadge>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <AdminStatCard label="Active members" value={activeProfiles.length} hint="Approved members with access" tone="positive" />
        <AdminStatCard
          label="Pending approvals"
          value={pendingProfiles.length}
          hint="Membership decisions needed"
          tone={pendingProfiles.length > 0 ? "warning" : "default"}
        />
        <AdminStatCard
          label="Pending invitations"
          value={pendingInvitations.length}
          hint="Invitations not yet accepted"
          tone={pendingInvitations.length > 0 ? "warning" : "default"}
        />
        <AdminStatCard
          label="Delivery issues"
          value={failedDeliveries.length}
          hint="Invitations marked as failed"
          tone={failedDeliveries.length > 0 ? "warning" : "default"}
        />
      </div>

      <div className="mt-8 grid gap-6 xl:grid-cols-[minmax(0,1.1fr)_minmax(0,0.9fr)]">
        <AdminSection
          title="Invite a new member"
          description="Invitations expire after seven days. The account remains pending until an administrator approves it."
        >
          <AdminInvitationForm />
          <p className="mt-4 text-[12px] leading-relaxed text-muted">
            Email delivery remains controlled by environment configuration. In local testing, verify invitation records and preview flows before sending real emails.
          </p>
        </AdminSection>

        <AdminSection
          title="Access guidance"
          description="Role and membership controls are enforced server-side."
        >
          <ul className="space-y-3 text-[14px] leading-relaxed text-body">
            <li className="rounded-card border border-line bg-paper px-4 py-3">
              <span className="font-semibold text-navy">Membership status</span> controls whether a person can access member areas.
            </li>
            <li className="rounded-card border border-line bg-paper px-4 py-3">
              <span className="font-semibold text-navy">System role</span> controls administrative access. Super Admin role changes remain restricted.
            </li>
            <li className="rounded-card border border-line bg-paper px-4 py-3">
              <span className="font-semibold text-navy">Reissued invitations</span> invalidate earlier links; only the newest link should work.
            </li>
          </ul>
        </AdminSection>
      </div>

      <div className="mt-6">
        <AdminSection
          title="Pending memberships"
          description="Accounts waiting for an administrator decision."
          action={<span className="text-[13px] font-medium text-muted">{pendingProfiles.length} pending</span>}
        >
          {pendingProfiles.length === 0 ? (
            <AdminEmptyState title="No memberships awaiting review">
              New invited or pending accounts will appear here when they need an approval decision.
            </AdminEmptyState>
          ) : (
            <ul className="grid gap-4 md:grid-cols-2">
              {pendingProfiles.map((member) => (
                <li
                  key={member.id}
                  className="rounded-card border border-line bg-paper p-5"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <h3 className="text-[16px] font-bold text-navy">
                        {member.display_name}
                      </h3>
                      <p className="mt-1 break-all text-[14px] text-body">
                        {member.email}
                      </p>
                    </div>
                    <AdminStatusBadge tone="warning">Pending</AdminStatusBadge>
                  </div>
                  <p className="mt-3 text-[12px] text-muted">
                    Registered {formatDate(member.created_at)}
                  </p>
                  <MembershipReviewActions member={member} />
                </li>
              ))}
            </ul>
          )}
        </AdminSection>
      </div>

      <div className="mt-6">
        <AdminSection
          title="Recent invitations"
          description="Invitation delivery and acceptance status."
          action={<span className="text-[13px] font-medium text-muted">{invitations.data.length} total</span>}
        >
          {invitations.data.length === 0 ? (
            <AdminEmptyState title="No invitations created">
              Invitations you create will appear here with their delivery and expiry status.
            </AdminEmptyState>
          ) : (
            <div className="overflow-x-auto">
              <table className="min-w-full border-collapse text-left">
                <thead>
                  <tr className="border-b border-line text-[11px] font-bold uppercase tracking-[0.08em] text-muted">
                    <th className="px-3 py-3 font-bold">Email</th>
                    <th className="px-3 py-3 font-bold">Status</th>
                    <th className="px-3 py-3 font-bold">Delivery</th>
                    <th className="px-3 py-3 font-bold">Expires</th>
                    <th className="px-3 py-3 font-bold">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {invitations.data.map((invitation) => (
                    <tr key={invitation.id} className="align-top">
                      <td className="px-3 py-4 text-[14px] font-medium text-navy break-all">{invitation.email}</td>
                      <td className="px-3 py-4">
                        <AdminStatusBadge
                          tone={
                            invitation.status === "accepted"
                              ? "positive"
                              : invitation.status === "pending"
                                ? "warning"
                                : "neutral"
                          }
                        >
                          {invitation.status}
                        </AdminStatusBadge>
                      </td>
                      <td className="px-3 py-4">
                        <AdminStatusBadge
                          tone={invitation.delivery_status === "failed" ? "danger" : "neutral"}
                        >
                          {invitation.delivery_status}
                        </AdminStatusBadge>
                      </td>
                      <td className="px-3 py-4 text-[13px] text-body whitespace-nowrap">{formatDate(invitation.expires_at)}</td>
                      <td className="px-3 py-4">
                        <InvitationActions invitation={invitation} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </AdminSection>
      </div>

      <div className="mt-6">
        <AdminSection
          title="Approved members"
          description="Active members with current system roles."
          action={<span className="text-[13px] font-medium text-muted">{activeProfiles.length} active</span>}
        >
          {activeProfiles.length === 0 ? (
            <AdminEmptyState title="No active member profiles">
              Approved members will appear here after their membership is activated.
            </AdminEmptyState>
          ) : (
            <div className="overflow-x-auto">
              <table className="min-w-full border-collapse text-left">
                <thead>
                  <tr className="border-b border-line text-[11px] font-bold uppercase tracking-[0.08em] text-muted">
                    <th className="px-3 py-3 font-bold">Member</th>
                    <th className="px-3 py-3 font-bold">Email</th>
                    <th className="px-3 py-3 font-bold">Role</th>
                    <th className="px-3 py-3 font-bold">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {activeProfiles.map((member) => (
                    <tr key={member.id} className="align-top">
                      <td className="px-3 py-4 text-[14px] font-semibold text-navy">{member.display_name}</td>
                      <td className="px-3 py-4 text-[13px] text-body break-all">{member.email}</td>
                      <td className="px-3 py-4">
                        <AdminStatusBadge tone={member.role === "super_admin" ? "positive" : member.role === "admin" ? "warning" : "neutral"}>
                          {member.role.replace("_", " ")}
                        </AdminStatusBadge>
                      </td>
                      <td className="px-3 py-4">
                        <MemberAdministrativeActions
                          member={member}
                          isSuperAdmin={isSuperAdmin}
                        />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </AdminSection>
      </div>

      {otherProfiles.length > 0 ? (
        <div className="mt-6">
          <AdminSection
            title="Rejected or revoked members"
            description="Inactive memberships retained for administrative record."
            action={<span className="text-[13px] font-medium text-muted">{otherProfiles.length} inactive</span>}
          >
            <ul className="grid gap-3">
              {otherProfiles.map((member) => (
                <li
                  key={member.id}
                  className="rounded-card border border-line bg-paper p-5"
                >
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="text-[14px] font-semibold text-navy">
                          {member.display_name}
                        </p>
                        <AdminStatusBadge tone={member.status === "revoked" ? "danger" : "neutral"}>
                          {member.status}
                        </AdminStatusBadge>
                      </div>
                      <p className="mt-1 break-all text-[13px] text-body">
                        {member.email}
                      </p>
                    </div>
                    <div className="sm:shrink-0">
                      <ReinviteMemberForm email={member.email} />
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          </AdminSection>
        </div>
      ) : null}
    </main>
  );
}
