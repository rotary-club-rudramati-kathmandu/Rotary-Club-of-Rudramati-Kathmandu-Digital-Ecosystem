import { z } from "zod";
import {
  invitationStatuses,
  membershipRoles,
  membershipStatuses,
} from "../types/membership";

export const emailSchema = z
  .string()
  .trim()
  .toLowerCase()
  .email()
  .max(254);

export const loginSchema = z.object({
  email: emailSchema,
  password: z.string().min(1).max(128),
});

export const invitationSchema = z.object({
  email: emailSchema,
});

// Mirrors supabase/config.jsonc `auth.minimum_password_length` (12) and the
// existing 128-character schema limit. Keep both in sync with Auth config.
export const MIN_PASSWORD_LENGTH = 12;
export const MAX_PASSWORD_LENGTH = 128;

export const acceptInvitationSchema = z
  .object({
    displayName: z.string().trim().min(1).max(120),
    password: z
      .string()
      .min(MIN_PASSWORD_LENGTH)
      .max(MAX_PASSWORD_LENGTH),
    confirmPassword: z
      .string()
      .min(MIN_PASSWORD_LENGTH)
      .max(MAX_PASSWORD_LENGTH),
  })
  .refine((value) => value.password === value.confirmPassword, {
    path: ["confirmPassword"],
    message: "Passwords do not match.",
  });

export const resetPasswordSchema = z
  .object({
    password: z
      .string()
      .min(MIN_PASSWORD_LENGTH)
      .max(MAX_PASSWORD_LENGTH),
    confirmPassword: z
      .string()
      .min(MIN_PASSWORD_LENGTH)
      .max(MAX_PASSWORD_LENGTH),
  })
  .refine((value) => value.password === value.confirmPassword, {
    path: ["confirmPassword"],
    message: "Passwords do not match.",
  });

export const profileSchema = z.object({
  displayName: z.string().trim().min(1).max(120),
});

export const membershipDecisionSchema = z.object({
  memberId: z.string().uuid(),
  decision: z.enum(["approved", "rejected"]),
  reason: z.string().trim().max(1000).optional(),
});

export const memberProfileSchema = z.object({
  id: z.string().uuid(),
  email: emailSchema,
  display_name: z.string().min(1).max(120),
  role: z.enum(membershipRoles),
  status: z.enum(membershipStatuses),
  created_at: z.string().min(1),
  updated_at: z.string().min(1),
  approved_at: z.string().nullable(),
});

export const memberProfileListSchema = z.array(memberProfileSchema);

export const membershipInvitationSchema = z.object({
  id: z.string().uuid(),
  email: emailSchema,
  status: z.enum(invitationStatuses),
  delivery_status: z.enum(["pending", "sent", "failed"]),
  expires_at: z.string().min(1),
  created_at: z.string().min(1),
  delivered_at: z.string().nullable(),
});

export const membershipInvitationListSchema = z.array(
  membershipInvitationSchema,
);

export const invitationReissueSchema = membershipInvitationSchema.pick({
  id: true,
  email: true,
  status: true,
});

export const emailContactSchema = z.object({
  id: z.string().uuid(),
  email: emailSchema,
  created_at: z.string().min(1),
  created_by: z.string().uuid().nullable(),
});

export const emailContactListSchema = z.array(emailContactSchema);

export const createEmailContactSchema = z.object({
  email: emailSchema,
});

export const deleteEmailContactSchema = z.object({
  id: z.string().uuid(),
});

export const invitationValidationStateSchema = z.enum([
  "valid",
  "expired",
  "revoked",
  "used",
  "unavailable",
  "invalid",
]);

/**
 * The auth callback posts the tokens from the email link to the server, which
 * exchanges them for an HttpOnly session cookie. The browser never writes a
 * Supabase auth cookie itself. The tokens are optional so a request that
 * already has a server-readable session (for example a reloaded callback) can
 * reuse it.
 */

export const sessionCompletionRequestSchema = z
  .object({
    invitationToken: z.string().regex(/^[A-Za-z0-9_-]{43}$/).optional(),
    code: z.string().min(1).max(2048).optional(),
    accessToken: z.string().min(1).max(8192).optional(),
    refreshToken: z.string().min(1).max(8192).optional(),
  })
  .refine(
    (value) =>
      (value.accessToken === undefined) ===
      (value.refreshToken === undefined),
    {
      path: ["refreshToken"],
      message: "An access token and a refresh token are required together.",
    },
  )
  .refine(
    (value) =>
      !(value.code && (value.accessToken || value.refreshToken)),
    {
      message: "Use either a PKCE code or an implicit session, not both.",
    },
  )
  .refine(
    (value) => !value.code || !value.invitationToken,
    {
      message: "PKCE recovery cannot be combined with an invitation.",
    },
  );

export const authCallbackResponseSchema = z.object({
  ok: z.boolean(),
  message: z.string().optional(),
});

export const bootstrapRequestSchema = z.object({
  userId: z.string().uuid(),
  email: emailSchema,
});

export const uuidSchema = z.string().uuid();
export const nullableUserIdSchema = uuidSchema.nullable();

export type LoginInput = z.infer<typeof loginSchema>;
export type InvitationInput = z.infer<typeof invitationSchema>;
export type AcceptInvitationInput = z.infer<typeof acceptInvitationSchema>;
export type ProfileInput = z.infer<typeof profileSchema>;
export type MembershipDecisionInput = z.infer<
  typeof membershipDecisionSchema
>;
