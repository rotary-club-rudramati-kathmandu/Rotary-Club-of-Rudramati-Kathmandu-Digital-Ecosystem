import "server-only";

import type { User } from "@supabase/supabase-js";
import { memberProfileSchema } from "@rotary/shared";
import type { MemberProfile } from "@rotary/shared";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export type MembershipAccess =
  | { kind: "unauthenticated" }
  | { kind: "profile-missing"; user: User }
  | { kind: "pending"; user: User; profile: MemberProfile }
  | { kind: "rejected"; user: User; profile: MemberProfile }
  | { kind: "revoked"; user: User; profile: MemberProfile }
  | { kind: "active"; user: User; profile: MemberProfile };

export async function getMembershipAccess(): Promise<MembershipAccess> {
  const supabase = await createSupabaseServerClient();

  // A corrupt, expired, or revoked cookie is an authentication problem, not a
  // server fault. Treat it as signed out so the visitor gets the sign-in page
  // instead of a 500 error.
  const { data: sessionData, error: sessionError } =
    await supabase.auth.getSession();
  if (sessionError || !sessionData.session) {
    return { kind: "unauthenticated" };
  }

  const { data: userData, error: userError } = await supabase.auth.getUser();
  if (userError || !userData.user) {
    return { kind: "unauthenticated" };
  }

  const { data, error } = await supabase
    .from("member_profiles")
    .select(
      "id,email,display_name,role,status,created_at,updated_at,approved_at",
    )
    .eq("id", userData.user.id)
    .maybeSingle();

  if (error) {
    throw new Error("Unable to load the membership profile.");
  }

  if (!data) {
    return { kind: "profile-missing", user: userData.user };
  }

  const profileResult = memberProfileSchema.safeParse(data);
  if (!profileResult.success) {
    throw new Error("The membership profile returned an invalid shape.");
  }

  const profile = profileResult.data;
  switch (profile.status) {
    case "pending":
      return { kind: "pending", user: userData.user, profile };
    case "rejected":
      return { kind: "rejected", user: userData.user, profile };
    case "revoked":
      return { kind: "revoked", user: userData.user, profile };
    case "active":
      return { kind: "active", user: userData.user, profile };
  }
}
