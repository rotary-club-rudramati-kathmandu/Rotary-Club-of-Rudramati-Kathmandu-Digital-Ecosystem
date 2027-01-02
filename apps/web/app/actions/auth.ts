"use server";

import {
  acceptInvitationSchema,
  emailSchema,
  loginSchema,
  resetPasswordSchema,
} from "@rotary/shared";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { hashInvitationToken } from "@/lib/invitation-token";
import {
  buildAuthCallbackUrl,
  resolveActionSiteOrigin,
} from "@/lib/site-origin";
import {
  INVITATION_COOKIE_NAME,
  expiredInvitationCookieOptions,
} from "@/lib/invitation-cookie";
import { getMembershipAccess } from "@/lib/membership";
import { PASSWORD_MESSAGES } from "@/lib/password-validation";
import { resolvePostLoginDestination } from "@/lib/auth-redirects";
import { notifyInvitationAccepted } from "@/lib/email/workflow-notifications";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export type FormActionState = {
  error?: string;
  message?: string;
  fieldErrors?: {
    displayName?: string;
    password?: string;
    confirmPassword?: string;
  };
};

const emptyState: FormActionState = {};

function invitationFieldErrors(
  issues: ReadonlyArray<{ code: string; path: readonly PropertyKey[]; message: string }>,
): NonNullable<FormActionState["fieldErrors"]> {
  const fieldErrors: NonNullable<FormActionState["fieldErrors"]> = {};

  for (const issue of issues) {
    const field = issue.path[0];
    if (
      field !== "displayName" &&
      field !== "password" &&
      field !== "confirmPassword"
    ) {
      continue;
    }
    if (fieldErrors[field]) {
      continue;
    }

    if (field === "displayName") {
      fieldErrors.displayName = "Enter your name.";
    } else if (issue.code === "invalid_type") {
      fieldErrors[field] =
        field === "confirmPassword"
          ? PASSWORD_MESSAGES.confirmRequired
          : PASSWORD_MESSAGES.required;
    } else if (issue.code === "too_small") {
      fieldErrors[field] = PASSWORD_MESSAGES.tooShort;
    } else if (issue.code === "too_big") {
      fieldErrors[field] = PASSWORD_MESSAGES.tooLong;
    } else if (field === "confirmPassword" && issue.code === "custom") {
      fieldErrors.confirmPassword = PASSWORD_MESSAGES.mismatch;
    } else {
      fieldErrors[field] = issue.message;
    }
  }

  return fieldErrors;
}

export async function loginAction(
  _previousState: FormActionState,
  formData: FormData,
): Promise<FormActionState> {
  const parsed = loginSchema.safeParse({
    email: formData.get("email"),
    password: formData.get("password"),
  });

  if (!parsed.success) {
    return { error: "Enter a valid email address and password." };
  }

  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.auth.signInWithPassword(parsed.data);

  if (error) {
    return { error: "Email or password is incorrect." };
  }

  const access = await getMembershipAccess();
  switch (access.kind) {
    case "active": {
      const requestedNext = formData.get("next");
      redirect(
        resolvePostLoginDestination({
          role: access.profile.role,
          requestedNext,
        }),
      );
    }
    case "pending":
      redirect("/pending-approval");
    case "rejected":
    case "revoked":
      redirect("/membership-unavailable");
    case "profile-missing":
    case "unauthenticated":
      await supabase.auth.signOut();
      return { error: "This account is not an active club membership." };
  }

  return emptyState;
}

export async function logoutAction() {
  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.auth.signOut();
  if (error) {
    throw new Error("Unable to sign out. Please try again.");
  }
  redirect("/login");
}

export async function requestPasswordResetAction(
  _previousState: FormActionState,
  formData: FormData,
): Promise<FormActionState> {
  const parsedEmail = emailSchema.safeParse(formData.get("email"));
  if (!parsedEmail.success) {
    return { error: "Enter a valid email address." };
  }

  const siteOrigin = resolveActionSiteOrigin();
  if (!siteOrigin.ok) {
    console.error("Password recovery request failed.", {
      code: "site_origin_unavailable",
    });
    return {
      error:
        "Password recovery is temporarily unavailable. Please contact the club.",
    };
  }

  const supabase = await createSupabaseServerClient();
  const callbackUrl = buildAuthCallbackUrl(siteOrigin.origin, {
    flow: "recovery",
  });
  const { error } = await supabase.auth.resetPasswordForEmail(
    parsedEmail.data,
    { redirectTo: callbackUrl },
  );

  if (error) {
    console.error("Password recovery request failed.", { code: error.code });
  }

  return {
    message:
      "If this address belongs to an eligible account, a recovery link will be sent. Check your inbox and spam folder.",
  };
}

export async function acceptInvitationAction(
  _previousState: FormActionState,
  formData: FormData,
): Promise<FormActionState> {
  const parsed = acceptInvitationSchema.safeParse({
    displayName: formData.get("displayName"),
    password: formData.get("password"),
    confirmPassword: formData.get("confirmPassword"),
  });

  if (!parsed.success) {
    return {
      fieldErrors: invitationFieldErrors(parsed.error.issues),
    };
  }

  const cookieStore = await cookies();
  const token = cookieStore.get(INVITATION_COOKIE_NAME)?.value;
  if (!token) {
    return { error: "This invitation link is missing or has expired." };
  }

  const supabase = await createSupabaseServerClient();
  const { data: userData, error: userError } = await supabase.auth.getUser();
  if (userError || !userData.user?.email_confirmed_at || !userData.user.email) {
    return {
      error:
        "Verify your invited email address before completing registration.",
    };
  }

  const tokenHash = hashInvitationToken(token);
  const { data: invitationState, error: validationError } =
    await supabase.rpc("validate_membership_invitation", {
      p_token_hash: tokenHash,
    });

  if (validationError || invitationState !== "valid") {
    return {
      error: invitationState === "expired"
        ? "This invitation has expired. Ask a club administrator to issue a new one."
        : "This invitation is invalid, revoked, or already used.",
    };
  }

  const { error: passwordError } = await supabase.auth.updateUser({
    password: parsed.data.password,
  });
  if (passwordError) {
    return {
      fieldErrors: {
        password:
          passwordError.code === "weak_password"
            ? "That password was rejected. Choose a different password that meets the requirements."
            : "We couldn't save your password. Please try again.",
      },
    };
  }

  const { error: acceptanceError } = await supabase.rpc(
    "accept_membership_invitation",
    {
      p_token_hash: tokenHash,
      p_display_name: parsed.data.displayName,
    },
  );

  if (acceptanceError) {
    if (acceptanceError.message === "invitation_invalid") {
      return {
        error:
          "This invitation is invalid, expired, revoked, or already used. Ask the club for a new invitation.",
      };
    }

    if (acceptanceError.message === "account_already_exists") {
      return {
        error:
          "This account already has an active or pending membership. Sign in to continue.",
      };
    }

    return {
      error:
        "Your password was saved, but your membership could not be completed. Reopen the newest invitation email and choose Complete invitation again, or contact the club administrator.",
    };
  }

  // The membership is already persisted. A notification failure must not undo
  // it; the sender logs the failure without exposing recipient details.
  await notifyInvitationAccepted({
    email: userData.user.email,
    displayName: parsed.data.displayName,
    dedupeContext: userData.user.id,
  });

  cookieStore.set({
    ...expiredInvitationCookieOptions(),
    name: INVITATION_COOKIE_NAME,
    value: "",
  });

  redirect("/pending-approval");
}

export async function resetPasswordAction(
  _previousState: FormActionState,
  formData: FormData,
): Promise<FormActionState> {
  const parsed = resetPasswordSchema.safeParse({
    password: formData.get("password"),
    confirmPassword: formData.get("confirmPassword"),
  });

  if (!parsed.success) {
    return {
      error:
        parsed.error.issues[0]?.message ??
        "Check the password fields and try again.",
    };
  }

  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase.auth.getUser();
  if (error || !data.user) {
    return {
      error: "Your recovery session has expired. Request a new recovery link.",
    };
  }

  const { error: updateError } = await supabase.auth.updateUser({
    password: parsed.data.password,
  });

  if (updateError) {
    return {
      error: "Your password could not be changed. Please try again.",
    };
  }

  redirect("/login?passwordUpdated=1");
}
