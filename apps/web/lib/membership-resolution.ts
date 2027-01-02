import * as React from "react";
import type { SupabaseClient, User } from "@supabase/supabase-js";
import type { Database } from "@rotary/database";
import { memberProfileSchema } from "@rotary/shared";

/**
 * React.cache dedupes work for the lifetime of one server request (e.g. admin
 * layout + page), never across requests. When React.cache is unavailable, the
 * plain function is returned so there is no module-level user cache.
 */
export function requestScoped<T extends (...args: never[]) => unknown>(fn: T): T {
  const requestCache = (
    React as { cache?: <U extends (...args: never[]) => unknown>(value: U) => U }
  ).cache;
  return typeof requestCache === "function" ? requestCache(fn) : fn;
}

export type MemberProfile = {
  id: string;
  email: string;
  display_name: string;
  role: "super_admin" | "admin" | "member";
  status: "pending" | "active" | "rejected" | "revoked";
  created_at: string;
  updated_at: string;
  approved_at: string | null;
};

export type MembershipAccess =
  | { kind: "unauthenticated" }
  | { kind: "profile-missing"; user: User }
  | { kind: "pending"; user: User; profile: MemberProfile }
  | { kind: "rejected"; user: User; profile: MemberProfile }
  | { kind: "revoked"; user: User; profile: MemberProfile }
  | { kind: "active"; user: User; profile: MemberProfile };

export function resolveMembershipAccessFromRecords(input: {
  authUser: User | null;
  authError: unknown;
  profile: MemberProfile | null;
  profileMissing: boolean;
  profileError: unknown;
}): MembershipAccess {
  if (input.authError || !input.authUser) {
    return { kind: "unauthenticated" };
  }

  if (input.profileError) {
    throw new Error("Unable to load the membership profile.");
  }

  if (input.profileMissing || !input.profile) {
    return { kind: "profile-missing", user: input.authUser };
  }

  switch (input.profile.status) {
    case "pending":
      return { kind: "pending", user: input.authUser, profile: input.profile };
    case "rejected":
      return { kind: "rejected", user: input.authUser, profile: input.profile };
    case "revoked":
      return { kind: "revoked", user: input.authUser, profile: input.profile };
    case "active":
      return { kind: "active", user: input.authUser, profile: input.profile };
    default:
      throw new Error("The membership profile returned an unknown status.");
  }
}

/**
 * Single authoritative membership resolution path used by both server pages
 * and the auth completion route. getUser() validates the session with Auth;
 * invalid/expired sessions are signed out, while profile DB failures and
 * malformed profile data throw instead of being disguised as unauthenticated.
 */
export async function resolveMembershipAccess(
  client: SupabaseClient<Database>,
): Promise<MembershipAccess> {
  const { data: userData, error: userError } = await client.auth.getUser();
  if (userError || !userData.user) {
    return resolveMembershipAccessFromRecords({
      authUser: null,
      authError: userError,
      profile: null,
      profileMissing: false,
      profileError: null,
    });
  }

  const { data, error } = await client
    .from("member_profiles")
    .select(
      "id,email,display_name,role,status,created_at,updated_at,approved_at",
    )
    .eq("id", userData.user.id)
    .maybeSingle();

  if (error) {
    return resolveMembershipAccessFromRecords({
      authUser: userData.user,
      authError: null,
      profile: null,
      profileMissing: false,
      profileError: error,
    });
  }

  if (!data) {
    return resolveMembershipAccessFromRecords({
      authUser: userData.user,
      authError: null,
      profile: null,
      profileMissing: true,
      profileError: null,
    });
  }

  const profileResult = memberProfileSchema.safeParse(data);
  if (!profileResult.success) {
    throw new Error("The membership profile returned an invalid shape.");
  }

  return resolveMembershipAccessFromRecords({
    authUser: userData.user,
    authError: null,
    profile: profileResult.data as MemberProfile,
    profileMissing: false,
    profileError: null,
  });
}
