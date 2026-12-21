"use server";

import {
  clubFormSchema,
  clubMembershipSchema,
} from "@rotary/shared";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import type { FormActionState } from "./auth";
import { databaseErrorMessage } from "@/lib/membership-action-errors";

const emptyState: FormActionState = {};

export async function createClubAction(
  _previousState: FormActionState,
  formData: FormData,
): Promise<FormActionState> {
  const supabase = await createSupabaseServerClient();
  const { data: userData, error: userError } = await supabase.auth.getUser();
  if (userError || !userData.user) {
    return { error: "You must be signed in to create a club." };
  }

  const parsed = clubFormSchema.safeParse({
    name: formData.get("name"),
    slug: formData.get("slug"),
    description: formData.get("description"),
    website: formData.get("website"),
    email: formData.get("email"),
    parent_club_id: formData.get("parent_club_id") || undefined,
  });

  if (!parsed.success) {
    return { error: "Please check the club details and try again." };
  }

  const { error } = await supabase.rpc("create_club", {
    p_name: parsed.data.name,
    p_slug: parsed.data.slug,
    p_description: parsed.data.description,
    p_website: parsed.data.website ?? null,
    p_email: parsed.data.email ?? null,
    p_parent_club_id: parsed.data.parent_club_id,
  } as never);

  if (error) {
    return { error: databaseErrorMessage(error.message) };
  }

  revalidatePath("/clubs");
  return { message: "Club created." };
}

export async function createClubMembershipAction(
  _previousState: FormActionState,
  formData: FormData,
): Promise<FormActionState> {
  const accessCheck = await requireClubAdminContext(formData.get("clubId") as string);
  if ("error" in accessCheck) {
    return accessCheck;
  }

  const parsed = clubMembershipSchema.safeParse({
    club_id: formData.get("clubId"),
    user_id: formData.get("userId"),
    role: formData.get("role"),
    status: formData.get("status"),
  });

  if (!parsed.success) {
    return { error: "Please check the membership details and try again." };
  }

  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.rpc("create_club_membership", {
    p_club_id: parsed.data.club_id,
    p_user_id: parsed.data.user_id,
    p_role: parsed.data.role,
    p_status: parsed.data.status,
  });

  if (error) {
    return { error: databaseErrorMessage(error.message) };
  }

  revalidatePath(`/clubs/${accessCheck.club.slug}/members`);
  return { message: "Membership updated." };
}

async function requireClubAdminContext(clubId: string) {
  const supabase = await createSupabaseServerClient();
  const { data: userData, error: userError } = await supabase.auth.getUser();
  if (userError || !userData.user) {
    return { error: "You must be signed in." } as const;
  }

  const { data: membership, error } = await supabase
    .from("club_memberships")
    .select("club_id,role,status")
    .eq("club_id", clubId)
    .eq("user_id", userData.user.id)
    .eq("status", "active")
    .maybeSingle();

  if (error || !membership || membership.role !== "admin") {
    return { error: "Club administrator access is required." } as const;
  }

  const { data: club } = await supabase
    .from("clubs")
    .select("id,name,slug")
    .eq("id", clubId)
    .eq("status", "active")
    .maybeSingle();

  if (!club) {
    return { error: "Club not found." } as const;
  }

  return { club };
}
