import "server-only";

import type { User } from "@supabase/supabase-js";
import type { ClubRecord, ClubMembershipRecord } from "@rotary/shared";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export type ClubAccess =
  | { kind: "unauthenticated" }
  | { kind: "no-access"; user: User; clubSlug: string }
  | { kind: "club-member"; user: User; club: ClubRecord; membership: ClubMembershipRecord }
  | { kind: "club-admin"; user: User; club: ClubRecord; membership: ClubMembershipRecord };

export async function getClubAccess(clubSlug: string): Promise<ClubAccess> {
  const supabase = await createSupabaseServerClient();

  const { data: sessionData, error: sessionError } =
    await supabase.auth.getSession();
  if (sessionError || !sessionData.session) {
    return { kind: "unauthenticated" };
  }

  const { data: userData, error: userError } = await supabase.auth.getUser();
  if (userError || !userData.user) {
    return { kind: "unauthenticated" };
  }

  const { data: club, error: clubError } = await supabase
    .from("clubs")
    .select(
      "id,name,slug,description,website,email,logo_url,parent_club_id,status,created_by,created_at,updated_at",
    )
    .eq("slug", clubSlug)
    .eq("status", "active")
    .maybeSingle();

  if (clubError) {
    throw new Error("Unable to load club.");
  }

  if (!club) {
    return { kind: "no-access", user: userData.user, clubSlug };
  }

  const { data: membership, error: membershipError } = await supabase
    .from("club_memberships")
    .select(
      "id,club_id,user_id,role,status,created_at,updated_at",
    )
    .eq("club_id", club.id)
    .eq("user_id", userData.user.id)
    .eq("status", "active")
    .maybeSingle();

  if (membershipError) {
    throw new Error("Unable to load club membership.");
  }

  if (!membership) {
    return { kind: "no-access", user: userData.user, clubSlug };
  }

  const clubRecord: ClubRecord = {
    id: club.id,
    name: club.name,
    slug: club.slug,
    description: club.description,
    website: club.website ?? null,
    email: club.email ?? null,
    logo_url: club.logo_url ?? null,
    parent_club_id: club.parent_club_id ?? null,
    status: club.status,
    created_by: club.created_by ?? null,
    created_at: club.created_at,
    updated_at: club.updated_at,
  };

  const membershipRecord: ClubMembershipRecord = {
    id: membership.id,
    club_id: membership.club_id,
    user_id: membership.user_id,
    role: membership.role,
    status: membership.status,
    created_at: membership.created_at,
    updated_at: membership.updated_at,
  };

  if (membership.role === "admin") {
    return { kind: "club-admin", user: userData.user, club: clubRecord, membership: membershipRecord };
  }

  return { kind: "club-member", user: userData.user, club: clubRecord, membership: membershipRecord };
}

export function isClubAdminAccess(
  access: Awaited<ReturnType<typeof getClubAccess>>,
): access is Extract<ClubAccess, { kind: "club-admin" }> {
  return access.kind === "club-admin";
}

export function isClubMemberAccess(
  access: Awaited<ReturnType<typeof getClubAccess>>,
): access is Extract<ClubAccess, { kind: "club-member" | "club-admin" }> {
  return access.kind === "club-member" || access.kind === "club-admin";
}
