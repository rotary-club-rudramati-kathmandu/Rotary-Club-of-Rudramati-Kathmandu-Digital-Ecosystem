
import "server-only";

import type { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { isValidEmailAddress } from "@/lib/email/application-sender";
import {
  isInvitationEmailDeliveryEnabled,
  isServiceRoleAuthFailure,
  SERVICE_ROLE_AUTH_FAILURE_MESSAGE,
  sendInvitationAuthEmail,
} from "@/lib/invitation-email";
import { createSupabaseEmailAuthClient } from "@/lib/supabase/email-auth";

type AdminClient = ReturnType<typeof createSupabaseAdminClient>;

export async function recordInvitationDeliveryFailure(
  admin: AdminClient,
  invitationId: string,
  failureMessage = "The invitation email could not be delivered. The invitation remains available to reissue. No existing Auth account was deleted.",
) {
  const { error } = await admin.rpc("set_invitation_delivery_status", {
    p_invitation_id: invitationId,
    p_sent: false,
  });

  if (error) {
    return {
      error: isServiceRoleAuthFailure(error)
        ? SERVICE_ROLE_AUTH_FAILURE_MESSAGE
        : "Invitation delivery failed and its status could not be updated. Review the invitation in Supabase before retrying.",
    };
  }

  return { error: failureMessage };
}

export async function deliverInvitation(
  admin: AdminClient,
  invitationId: string,
  email: string,
  redirectTo: string,
  flow: "invite" | "magiclink" = "invite",
) {
  if (!isValidEmailAddress(email)) {
    return recordInvitationDeliveryFailure(
      admin,
      invitationId,
      "The invitation email address is not valid. Correct the invitation before retrying.",
    );
  }

  if (!isInvitationEmailDeliveryEnabled()) {
    return recordInvitationDeliveryFailure(
      admin,
      invitationId,
      "Invitation email delivery is not enabled for this environment. The invitation is saved and can be reissued after delivery is enabled.",
    );
  }

  let deliveryFailed = false;

  try {
    const auth =
      flow === "magiclink"
        ? createSupabaseEmailAuthClient().auth
        : admin.auth;

    deliveryFailed = !(await sendInvitationAuthEmail(
      auth,
      flow,
      email,
      redirectTo,
    ));
  } catch {
    deliveryFailed = true;
  }

  if (deliveryFailed) {
    return recordInvitationDeliveryFailure(admin, invitationId);
  }

  const { error } = await admin.rpc("set_invitation_delivery_status", {
    p_invitation_id: invitationId,
    p_sent: true,
  });

  if (error) {
    return {
      error:
        "The invitation email was accepted by the provider, but delivery state could not be recorded. Do not retry until the invitation is reviewed.",
    };
  }

  return { error: null };
}
