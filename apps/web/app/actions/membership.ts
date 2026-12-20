"use server";

import {
  invitationReissueSchema,
  invitationSchema,
  membershipDecisionSchema,
  profileSchema,
  uuidSchema,
} from "@rotary/shared";
import { revalidatePath } from "next/cache";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import {
  buildInvitationRedirectUrl,
  createInvitationToken,
} from "@/lib/invitation-token";
import { prepareInvitationDelivery } from "@/lib/invitation-email";
import {
  deliverInvitationAfterReissue,
  type ReissuePlan,
} from "@/lib/invitation-reissue";
import {
  deliverInvitation,
  recordInvitationDeliveryFailure,
} from "@/lib/invitations";
import { getMembershipAccess } from "@/lib/membership";
import { databaseErrorMessage } from "@/lib/membership-action-errors";
import {
  INVITATION_COOKIE_NAME,
  expiredInvitationCookieOptions,
} from "@/lib/invitation-cookie";
import { resolveActionSiteOrigin } from "@/lib/site-origin";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import type { FormActionState } from "./auth";

function isActiveAdministrator(
  access: Awaited<ReturnType<typeof getMembershipAccess>>,
) {
  return (
    access.kind === "active" &&
    (access.profile.role === "admin" || access.profile.role === "super_admin")
  );
}

export async function createInvitationAction(
  _previousState: FormActionState,
  formData: FormData,
): Promise<FormActionState> {
  const access = await getMembershipAccess();
  if (!isActiveAdministrator(access)) {
    return { error: "Administrator access is required." };
  }

  const parsed = invitationSchema.safeParse({
    email: formData.get("email"),
  });
  if (!parsed.success) {
    return { error: "Enter a valid email address." };
  }

  if (!process.env.SUPABASE_SERVICE_ROLE_KEY) {
    return { error: "Server-side invitation delivery is not configured." };
  }

  const siteOrigin = resolveActionSiteOrigin();
  if (!siteOrigin.ok) {
    return { error: siteOrigin.error };
  }

  const invitationToken = createInvitationToken();
  const redirectTo = buildInvitationRedirectUrl(
    siteOrigin.origin,
    invitationToken.token,
  );

  const supabase = await createSupabaseServerClient();
  const expiresAt = new Date(
    Date.now() + 7 * 24 * 60 * 60 * 1000,
  ).toISOString();
  const { data, error } = await supabase.rpc("create_membership_invitation", {
    p_email: parsed.data.email,
    p_token_hash: invitationToken.tokenHash,
    p_expires_at: expiresAt,
  });

  if (error) {
    return { error: databaseErrorMessage(error.message) };
  }

  const invitationId = uuidSchema.safeParse(data);
  if (!invitationId.success) {
    throw new Error("The database returned an invalid invitation identifier.");
  }

  const admin = createSupabaseAdminClient();
  const plan = await prepareInvitationDelivery(admin, parsed.data.email);
  if (plan.flow === null) {
    await recordInvitationDeliveryFailure(admin, invitationId.data);
    return { error: plan.error };
  }

  const delivery = await deliverInvitation(
    admin,
    invitationId.data,
    parsed.data.email,
    redirectTo,
    plan.flow,
  );

  if (delivery.error) {
    return { error: delivery.error };
  }

  revalidatePath("/admin/members");
  return { message: "Invitation email sent." };
}

export async function reissueInvitationAction(
  _previousState: FormActionState,
  formData: FormData,
): Promise<FormActionState> {
  const access = await getMembershipAccess();
  if (!isActiveAdministrator(access)) {
    return { error: "Administrator access is required." };
  }

  const invitationId = uuidSchema.safeParse(formData.get("invitationId"));
  if (!invitationId.success) {
    return { error: "Choose a valid invitation." };
  }

  if (!process.env.SUPABASE_SERVICE_ROLE_KEY) {
    return { error: "Server-side invitation delivery is not configured." };
  }

  const supabase = await createSupabaseServerClient();
  const { data: invitationData, error: loadError } = await supabase
    .from("membership_invitations")
    .select(
      "id,email,status,delivery_status,expires_at,created_at,delivered_at",
    )
    .eq("id", invitationId.data)
    .maybeSingle();

  if (loadError || !invitationData) {
    return { error: "The invitation could not be found." };
  }

  const invitation = invitationReissueSchema.safeParse(invitationData);
  if (!invitation.success) {
    throw new Error("The invitation record returned an invalid shape.");
  }

  if (
    invitation.data.status === "accepted" ||
    invitation.data.status === "revoked"
  ) {
    return { error: "This invitation can no longer be reissued." };
  }

  const admin = createSupabaseAdminClient();
  const delivery = await deliverInvitationAfterReissue<ReissuePlan>(
    async () => {
      const siteOrigin = resolveActionSiteOrigin();
      if (!siteOrigin.ok) {
        return { ok: false, error: siteOrigin.error };
      }

      const plan = await prepareInvitationDelivery(
        admin,
        invitation.data.email,
      );
      if (plan.flow === null) {
        return { ok: false, error: plan.error };
      }

      const newToken = createInvitationToken();
      const expiresAt = new Date(
        Date.now() + 7 * 24 * 60 * 60 * 1000,
      ).toISOString();

      return {
        ok: true,
        value: {
          flow: plan.flow,
          tokenHash: newToken.tokenHash,
          expiresAt,
          redirectTo: buildInvitationRedirectUrl(
            siteOrigin.origin,
            newToken.token,
          ),
        },
      };
    },
    (prepared) =>
      supabase.rpc("reissue_membership_invitation", {
        p_invitation_id: invitation.data.id,
        p_token_hash: prepared.tokenHash,
        p_expires_at: prepared.expiresAt,
      }),
    (prepared) =>
      deliverInvitation(
        admin,
        invitation.data.id,
        invitation.data.email,
        prepared.redirectTo,
        prepared.flow,
      ),
    databaseErrorMessage,
  );

  if (delivery.error) {
    return { error: delivery.error };
  }

  revalidatePath("/admin/members");
  return { message: "A new invitation email was sent." };
}

export async function revokeInvitationAction(
  _previousState: FormActionState,
  formData: FormData,
): Promise<FormActionState> {
  const access = await getMembershipAccess();
  if (!isActiveAdministrator(access)) {
    return { error: "Administrator access is required." };
  }

  const invitationId = uuidSchema.safeParse(formData.get("invitationId"));
  if (!invitationId.success) {
    return { error: "Choose a valid invitation." };
  }

  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.rpc("revoke_membership_invitation", {
    p_invitation_id: invitationId.data,
  });

  if (error) {
    return { error: databaseErrorMessage(error.message) };
  }

  revalidatePath("/admin/members");
  return { message: "Invitation revoked." };
}

export async function decideMembershipAction(
  _previousState: FormActionState,
  formData: FormData,
): Promise<FormActionState> {
  const access = await getMembershipAccess();
  if (!isActiveAdministrator(access)) {
    return { error: "Administrator access is required." };
  }

  const parsed = membershipDecisionSchema.safeParse({
    memberId: formData.get("memberId"),
    decision: formData.get("decision"),
    reason: formData.get("reason") || undefined,
  });
  if (!parsed.success) {
    return { error: "Choose a valid membership decision." };
  }

  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.rpc("decide_membership", {
    p_member_id: parsed.data.memberId,
    p_decision: parsed.data.decision,
    p_reason: parsed.data.reason,
  });

  if (error) {
    return { error: databaseErrorMessage(error.message) };
  }

  revalidatePath("/admin/members");
  return {
    message:
      parsed.data.decision === "approved"
        ? "Membership approved."
        : "Membership declined.",
  };
}

export async function revokeMemberAction(
  _previousState: FormActionState,
  formData: FormData,
): Promise<FormActionState> {
  const access = await getMembershipAccess();
  if (!isActiveAdministrator(access)) {
    return { error: "Administrator access is required." };
  }

  const memberId = uuidSchema.safeParse(formData.get("memberId"));
  if (!memberId.success) {
    return { error: "Choose a valid member." };
  }

  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.rpc("decide_membership", {
    p_member_id: memberId.data,
    p_decision: "revoked",
  });

  if (error) {
    return { error: databaseErrorMessage(error.message) };
  }

  revalidatePath("/admin/members");
  return { message: "Membership access revoked." };
}

export async function grantAdminRoleAction(
  _previousState: FormActionState,
  formData: FormData,
): Promise<FormActionState> {
  const access = await getMembershipAccess();
  if (access.kind !== "active" || access.profile.role !== "super_admin") {
    return { error: "Super Admin access is required." };
  }

  const memberId = uuidSchema.safeParse(formData.get("memberId"));
  if (!memberId.success) {
    return { error: "Choose a valid active member." };
  }

  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.rpc("grant_admin_role", {
    p_member_id: memberId.data,
  });

  if (error) {
    return { error: databaseErrorMessage(error.message) };
  }

  revalidatePath("/admin/members");
  return { message: "Administrator role granted." };
}

export async function revokeAdminRoleAction(
  _previousState: FormActionState,
  formData: FormData,
): Promise<FormActionState> {
  const access = await getMembershipAccess();
  if (access.kind !== "active" || access.profile.role !== "super_admin") {
    return { error: "Super Admin access is required." };
  }

  const memberId = uuidSchema.safeParse(formData.get("memberId"));
  if (!memberId.success) {
    return { error: "Choose a valid administrator." };
  }

  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.rpc("revoke_admin_role", {
    p_member_id: memberId.data,
  });

  if (error) {
    return { error: databaseErrorMessage(error.message) };
  }

  revalidatePath("/admin/members");
  return { message: "Administrator role revoked." };
}

export async function transferSuperAdminAction(
  _previousState: FormActionState,
  formData: FormData,
): Promise<FormActionState> {
  const access = await getMembershipAccess();
  if (access.kind !== "active" || access.profile.role !== "super_admin") {
    return { error: "Super Admin access is required." };
  }

  const newSuperAdminId = uuidSchema.safeParse(formData.get("memberId"));
  if (!newSuperAdminId.success) {
    return { error: "Choose an active administrator." };
  }

  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.rpc("transfer_super_admin", {
    p_new_super_admin_id: newSuperAdminId.data,
  });

  if (error) {
    return { error: databaseErrorMessage(error.message) };
  }

  revalidatePath("/admin/members");
  redirect("/member");
}

export async function updateProfileAction(
  _previousState: FormActionState,
  formData: FormData,
): Promise<FormActionState> {
  const access = await getMembershipAccess();
  if (access.kind !== "active") {
    return { error: "An active membership is required." };
  }

  const parsed = profileSchema.safeParse({
    displayName: formData.get("displayName"),
  });
  if (!parsed.success) {
    return { error: "Enter a display name between 1 and 120 characters." };
  }

  const supabase = await createSupabaseServerClient();
  const { error } = await supabase
    .from("member_profiles")
    .update({ display_name: parsed.data.displayName })
    .eq("id", access.user.id);

  if (error) {
    return { error: "Your profile could not be updated. Please try again." };
  }

  revalidatePath("/member");
  return { message: "Profile updated." };
}

export async function clearInvitationCookie() {
  const cookieStore = await cookies();
  cookieStore.set({
    ...expiredInvitationCookieOptions(),
    name: INVITATION_COOKIE_NAME,
    value: "",
  });
  redirect("/login");
}
