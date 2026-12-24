
export type InvitationEmailFlow = "invite" | "magiclink";

type InvitationAuthClient = {
  admin: {
    inviteUserByEmail(
      email: string,
      options: { redirectTo: string },
    ): Promise<{
      data: { user: unknown | null } | null;
      error: unknown | null;
    }>;
  };
  signInWithOtp(credentials: {
    email: string;
    options: {
      emailRedirectTo: string;
      shouldCreateUser: false;
    };
  }): Promise<{ error: unknown | null }>;
};

const uuidPattern =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function parseUserId(value: unknown) {
  if (value === null || value === undefined) {
    return { valid: true as const, id: null };
  }

  if (typeof value !== "string" || !uuidPattern.test(value)) {
    return { valid: false as const, id: null };
  }

  return { valid: true as const, id: value };
}

/**
 * PostgREST rejects a service-role key that belongs to another Supabase project
 * (or an expired/invalid JWT) with HTTP 401 before the RPC is ever executed.
 * Detect the authentication failure without logging or exposing key material.
 */
export function isServiceRoleAuthFailure(error: unknown) {
  if (!error || typeof error !== "object") {
    return false;
  }

  const candidate = error as {
    status?: unknown;
    code?: unknown;
    message?: unknown;
  };

  return (
    candidate.status === 401 ||
    candidate.code === "PGRST301" ||
    (typeof candidate.message === "string" &&
      /invalid jwt|jwt expired|jwt signature/i.test(candidate.message))
  );
}

export const SERVICE_ROLE_AUTH_FAILURE_MESSAGE =
  "The invitation service could not authenticate with the database. Contact the system administrator to check the server Supabase service-role configuration. No invitation email was sent.";

export type InvitationAdministrativeClient = {
  rpc(
    name: "find_auth_user_id",
    parameters: { p_email: string },
  ): PromiseLike<{ data: unknown; error: unknown | null }>;
  auth: {
    admin: {
      getUserById(id: string): PromiseLike<{
        data: {
          user: {
            email?: string | null;
            email_confirmed_at?: string | null;
          } | null;
        };
        error: unknown | null;
      }>;
    };
  };
};

export type InvitationDeliveryPlan =
  | { flow: "invite" | "magiclink"; error: null }
  | { flow: null; error: string };

export async function prepareInvitationDelivery(
  admin: InvitationAdministrativeClient,
  email: string,
): Promise<InvitationDeliveryPlan> {
  const { data, error } = await admin.rpc("find_auth_user_id", {
    p_email: email,
  });

  if (error) {
    return {
      flow: null,
      error: isServiceRoleAuthFailure(error)
        ? SERVICE_ROLE_AUTH_FAILURE_MESSAGE
        : "The existing invitation account could not be checked. Contact the system administrator.",
    };
  }

  const userId = parseUserId(data);

  if (!userId.valid) {
    return {
      flow: null,
      error: "The Auth service returned an invalid user identifier.",
    };
  }

  if (userId.id === null) {
    return { flow: "invite", error: null };
  }

  const { data: userData, error: userError } =
    await admin.auth.admin.getUserById(userId.id);

  if (
    userError ||
    !userData.user ||
    userData.user.email?.toLowerCase() !== email.toLowerCase()
  ) {
    return {
      flow: null,
      error: "The existing invitation account could not be verified safely.",
    };
  }

  if (!userData.user.email_confirmed_at) {
    return {
      flow: null,
      error:
        "An unconfirmed account already exists for this email. It has not been deleted. Review or recover that account before sending another invitation.",
    };
  }

  return { flow: "magiclink", error: null };
}

export function getReissueInvitationEmailFlow(
  emailConfirmed: boolean,
): InvitationEmailFlow | null {
  return emailConfirmed ? "magiclink" : null;
}

/**
 * Supabase Auth sends invite and magic-link emails outside the application
 * sender, so the same explicit opt-in must gate this delivery path too.
 */
export function isInvitationEmailDeliveryEnabled() {
  return process.env.EMAIL_DELIVERY_ENABLED === "true";
}

export async function sendInvitationAuthEmail(
  auth: InvitationAuthClient,
  flow: InvitationEmailFlow,
  email: string,
  redirectTo: string,
) {
  if (flow === "magiclink") {
    const { error } = await auth.signInWithOtp({
      email,
      options: {
        emailRedirectTo: redirectTo,
        shouldCreateUser: false,
      },
    });

    return !error;
  }

  const { data, error } = await auth.admin.inviteUserByEmail(email, {
    redirectTo,
  });

  return !error && Boolean(data?.user);
}
