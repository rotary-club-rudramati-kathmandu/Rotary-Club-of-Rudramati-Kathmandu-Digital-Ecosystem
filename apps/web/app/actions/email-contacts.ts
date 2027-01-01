"use server";

import { revalidatePath } from "next/cache";
import {
  createEmailContactSchema,
  deleteEmailContactSchema,
} from "@rotary/shared";
import { getMembershipAccess } from "@/lib/membership";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import type { FormActionState } from "./auth";

function isActiveAdministrator(
  access: Awaited<ReturnType<typeof getMembershipAccess>>,
): access is Extract<
  Awaited<ReturnType<typeof getMembershipAccess>>,
  { kind: "active" }
> {
  return (
    access.kind === "active" &&
    (access.profile.role === "admin" || access.profile.role === "super_admin")
  );
}

function contactError(message: string) {
  if (message.includes("email_contacts_email_normalized_key")) {
    return "This email address has already been added.";
  }
  if (message.includes("row-level security") || message.includes("permission")) {
    return "You do not have permission to manage email contacts.";
  }
  return "The email contact could not be saved. Please try again.";
}

export async function addEmailContactAction(
  _previousState: FormActionState,
  formData: FormData,
): Promise<FormActionState> {
  const access = await getMembershipAccess();
  if (!isActiveAdministrator(access)) {
    return { error: "Administrator access is required." };
  }
  const actorId = access.user.id;

  const parsed = createEmailContactSchema.safeParse({
    email: formData.get("email"),
  });
  if (!parsed.success) {
    return { error: "Enter a valid email address." };
  }

  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.from("email_contacts").insert({
    email: parsed.data.email,
    created_by: actorId,
  });

  if (error) {
    return { error: contactError(error.message) };
  }

  revalidatePath("/admin/email-contacts");
  return { message: "Email address added." };
}

export async function removeEmailContactAction(
  _previousState: FormActionState,
  formData: FormData,
): Promise<FormActionState> {
  const access = await getMembershipAccess();
  if (!isActiveAdministrator(access)) {
    return { error: "Administrator access is required." };
  }

  const parsed = deleteEmailContactSchema.safeParse({
    id: formData.get("id"),
  });
  if (!parsed.success) {
    return { error: "Choose a valid email contact." };
  }

  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase
    .from("email_contacts")
    .delete()
    .eq("id", parsed.data.id)
    .select("id")
    .maybeSingle();

  if (error) {
    if (error.message.includes("row-level security") || error.message.includes("permission")) {
      return { error: "You do not have permission to remove email contacts." };
    }
    return { error: "The email contact could not be removed. Please try again." };
  }

  if (!data) {
    return { error: "This email address was already removed or could not be found." };
  }

  revalidatePath("/admin/email-contacts");
  return { message: "Email address removed." };
}
