"use server";

import { redirect } from "next/navigation";
import { getClubAccess } from "@/lib/club-access";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export async function getClubAdminData(clubSlug: string) {
  const access = await getClubAccess(clubSlug);

  if (access.kind === "unauthenticated") {
    redirect("/login");
  }
  if (access.kind !== "club-admin") {
    redirect("/access-denied");
  }

  const supabase = await createSupabaseServerClient();

  const { data: memberships, error } = await supabase
    .from("club_memberships")
    .select("id,user_id,role,status,created_at,updated_at")
    .eq("club_id", access.club.id)
    .order("created_at", { ascending: true });

  if (error) {
    throw new Error("Unable to load club memberships.");
  }

  const userIds = (memberships ?? []).map((m) => m.user_id);
  const { data: profiles, error: profileError } = await supabase
    .from("member_profiles")
    .select("id,email,display_name,role,status")
    .in("id", userIds);

  if (profileError) {
    throw new Error("Unable to load member profiles.");
  }

  const profileById = new Map(
    (profiles ?? []).map((p) => [p.id, p]),
  );

  return {
    club: access.club,
    memberships: (memberships ?? []).map((m) => ({
      ...m,
      profile: profileById.get(m.user_id) ?? null,
    })),
  };
}
