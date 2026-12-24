"use server";

import {
  announcementFormSchema,
  eventFormSchema,
  mediaUploadMetaSchema,
  newsFormSchema,
  projectFormSchema,
  slugify,
} from "@rotary/shared";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { resolveContentWriteMetadata } from "@/lib/content-metadata";
import { isSafeMediaObjectPath, mediaRouteUrl } from "@/lib/media";
import { getMembershipAccess } from "@/lib/membership";
import { processNotificationQueue } from "@/lib/notifications/queue";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import type { FormActionState } from "./auth";

const MAX_UPLOAD_BYTES = 5 * 1024 * 1024;
const ALLOWED_IMAGE_TYPES = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/gif",
]);

function checkbox(formData: FormData, name: string) {
  return formData.get(name) === "on" || formData.get(name) === "true";
}

function normalizeSlug(input: unknown, title: string) {
  const raw = typeof input === "string" ? input.trim() : "";
  const slug = raw.length > 0 ? raw.toLowerCase() : slugify(title);
  if (!slug || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) {
    return null;
  }
  return slug;
}

async function adminContext() {
  const access = await getMembershipAccess();
  if (
    access.kind !== "active" ||
    (access.profile.role !== "admin" && access.profile.role !== "super_admin")
  ) {
    return { error: "Administrator access is required." as const };
  }
  const supabase = await createSupabaseServerClient();
  return { access, supabase };
}

function contentError(message: string) {
  if (
    message.includes("duplicate key") ||
    message.includes("projects_slug_key") ||
    message.includes("news_articles_slug_key") ||
    message.includes("events_slug_key")
  ) {
    return "A record with this slug already exists.";
  }
  if (message.includes("row-level security") || message.includes("permission")) {
    return "Your account is not allowed to change this content.";
  }
  return "The content could not be saved. Please try again.";
}

function revalidateContent(kind: "projects" | "news" | "events" | "announcements") {
  revalidatePath("/admin");
  revalidatePath(`/admin/${kind}`);
  revalidatePath(`/${kind}`);
  revalidatePath("/");
}

async function wakeNotificationWorker() {
  try {
    await processNotificationQueue({ limitEvents: 5, limitDeliveries: 20 });
  } catch {
    // The mutation is already committed. The worker can retry the durable
    // event safely from the queue; never turn a notification issue into a
    // failed content save.
  }
}

export async function saveProjectAction(
  _previousState: FormActionState,
  formData: FormData,
): Promise<FormActionState> {
  const context = await adminContext();
  if ("error" in context) return { error: context.error };

  const parsed = projectFormSchema.safeParse({
    id: formData.get("id") || undefined,
    title: formData.get("title"),
    slug: formData.get("slug") || "",
    summary: formData.get("summary"),
    body: formData.get("body") || "",
    category: formData.get("category") || "Community Service",
    location: formData.get("location") || "",
    projectDate: formData.get("projectDate") || "",
    imageUrl: formData.get("imageUrl") || "",
    status: formData.get("status") || "draft",
    visibility: formData.get("visibility") || "public",
    featured: checkbox(formData, "featured"),
  });
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Check the form fields." };
  }
  const input = parsed.data;
  const slug = normalizeSlug(input.slug, input.title);
  if (!slug) return { error: "Enter a valid slug." };

  const nowIso = new Date().toISOString();
  const existing = input.id
    ? await context.supabase
        .from("projects")
        .select("id, published_at, created_by")
        .eq("id", input.id)
        .maybeSingle()
    : null;
  if (input.id && (existing?.error || !existing?.data)) {
    return { error: "The project could not be found." };
  }
  const metadata = resolveContentWriteMetadata({
    existing: existing?.data ?? null,
    status: input.status,
    actorId: context.access.user.id,
    nowIso,
    creatorField: "created_by",
  });
  const payload = {
    slug,
    title: input.title,
    summary: input.summary,
    body: input.body,
    category: input.category,
    location: input.location,
    project_date: input.projectDate,
    image_url: input.imageUrl,
    status: input.status,
    visibility: input.visibility,
    featured: input.featured,
    ...metadata,
  };

  const { error } = input.id
    ? await context.supabase
        .from("projects")
        .update(payload)
        .eq("id", input.id)
    : await context.supabase.from("projects").insert(payload);

  if (error) return { error: contentError(error.message) };

  revalidateContent("projects");
  if (input.id) revalidatePath(`/projects/${slug}`);
  if (input.status === "published") await wakeNotificationWorker();
  return {
    message:
      input.status === "published" ? "Project saved and published." : "Project saved as draft.",
  };
}

export async function saveNewsAction(
  _previousState: FormActionState,
  formData: FormData,
): Promise<FormActionState> {
  const context = await adminContext();
  if ("error" in context) return { error: context.error };

  const parsed = newsFormSchema.safeParse({
    id: formData.get("id") || undefined,
    title: formData.get("title"),
    slug: formData.get("slug") || "",
    summary: formData.get("summary"),
    body: formData.get("body") || "",
    category: formData.get("category") || "Club News",
    imageUrl: formData.get("imageUrl") || "",
    status: formData.get("status") || "draft",
    visibility: formData.get("visibility") || "public",
  });
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Check the form fields." };
  }
  const input = parsed.data;
  const slug = normalizeSlug(input.slug, input.title);
  if (!slug) return { error: "Enter a valid slug." };

  const nowIso = new Date().toISOString();
  const existing = input.id
    ? await context.supabase
        .from("news_articles")
        .select("id, published_at, author_id")
        .eq("id", input.id)
        .maybeSingle()
    : null;
  if (input.id && (existing?.error || !existing?.data)) {
    return { error: "The article could not be found." };
  }
  const metadata = resolveContentWriteMetadata({
    existing: existing?.data ?? null,
    status: input.status,
    actorId: context.access.user.id,
    nowIso,
    creatorField: "author_id",
  });
  const payload = {
    slug,
    title: input.title,
    summary: input.summary,
    body: input.body,
    category: input.category,
    cover_image_url: input.imageUrl,
    status: input.status,
    visibility: input.visibility,
    ...metadata,
  };

  const { error } = input.id
    ? await context.supabase.from("news_articles").update(payload).eq("id", input.id)
    : await context.supabase.from("news_articles").insert(payload);

  if (error) return { error: contentError(error.message) };

  revalidateContent("news");
  if (input.id) revalidatePath(`/news/${slug}`);
  if (input.status === "published") await wakeNotificationWorker();
  return { message: input.status === "published" ? "Article saved and published." : "Article saved as draft." };
}

export async function saveAnnouncementAction(
  _previousState: FormActionState,
  formData: FormData,
): Promise<FormActionState> {
  const context = await adminContext();
  if ("error" in context) return { error: context.error };

  const parsed = announcementFormSchema.safeParse({
    id: formData.get("id") || undefined,
    title: formData.get("title"),
    body: formData.get("body"),
    status: formData.get("status") || "draft",
    visibility: formData.get("visibility") || "public",
    pinned: checkbox(formData, "pinned"),
  });
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Check the form fields." };
  }
  const input = parsed.data;
  const nowIso = new Date().toISOString();
  const existing = input.id
    ? await context.supabase
        .from("announcements")
        .select("id, published_at, created_by")
        .eq("id", input.id)
        .maybeSingle()
    : null;
  if (input.id && (existing?.error || !existing?.data)) {
    return { error: "The announcement could not be found." };
  }
  const metadata = resolveContentWriteMetadata({
    existing: existing?.data ?? null,
    status: input.status,
    actorId: context.access.user.id,
    nowIso,
    creatorField: "created_by",
  });
  const payload = {
    title: input.title,
    body: input.body,
    status: input.status,
    visibility: input.visibility,
    pinned: input.pinned,
    ...metadata,
  };

  const { error } = input.id
    ? await context.supabase.from("announcements").update(payload).eq("id", input.id)
    : await context.supabase.from("announcements").insert(payload);

  if (error) return { error: contentError(error.message) };

  revalidateContent("announcements");
  if (input.status === "published") await wakeNotificationWorker();
  return { message: input.status === "published" ? "Announcement saved and published." : "Announcement saved as draft." };
}

export async function saveEventAction(
  _previousState: FormActionState,
  formData: FormData,
): Promise<FormActionState> {
  const context = await adminContext();
  if ("error" in context) return { error: context.error };

  const startsRaw = String(formData.get("startsAt") ?? "");
  const endsRaw = String(formData.get("endsAt") ?? "");
  const parsed = eventFormSchema.safeParse({
    id: formData.get("id") || undefined,
    title: formData.get("title"),
    slug: formData.get("slug") || "",
    description: formData.get("description"),
    location: formData.get("location") || "",
    startsAt: startsRaw,
    endsAt: endsRaw,
    status: formData.get("status") || "draft",
    visibility: formData.get("visibility") || "public",
  });
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Check the form fields." };
  }
  const input = parsed.data;
  const slug = normalizeSlug(input.slug, input.title);
  if (!slug) return { error: "Enter a valid slug." };

  const starts = new Date(input.startsAt);
  const ends = input.endsAt ? new Date(input.endsAt) : null;
  if (Number.isNaN(starts.getTime()) || (ends && Number.isNaN(ends.getTime()))) {
    return { error: "Enter valid event dates." };
  }

  const nowIso = new Date().toISOString();
  const existing = input.id
    ? await context.supabase
        .from("events")
        .select("id, published_at, created_by")
        .eq("id", input.id)
        .maybeSingle()
    : null;
  if (input.id && (existing?.error || !existing?.data)) {
    return { error: "The event could not be found." };
  }
  const metadata = resolveContentWriteMetadata({
    existing: existing?.data ?? null,
    status: input.status,
    actorId: context.access.user.id,
    nowIso,
    creatorField: "created_by",
  });
  const payload = {
    slug,
    title: input.title,
    description: input.description,
    location: input.location,
    starts_at: starts.toISOString(),
    ends_at: ends ? ends.toISOString() : null,
    status: input.status,
    visibility: input.visibility,
    ...metadata,
  };

  const { error } = input.id
    ? await context.supabase.from("events").update(payload).eq("id", input.id)
    : await context.supabase.from("events").insert(payload);

  if (error) return { error: contentError(error.message) };

  revalidateContent("events");
  if (input.id) revalidatePath(`/events/${slug}`);
  if (input.status === "published" || input.status === "archived") await wakeNotificationWorker();
  return { message: input.status === "published" ? "Event saved and published." : "Event saved as draft." };
}

type DeletableKind = "projects" | "news_articles" | "announcements" | "events";

export async function deleteContentAction(
  _previousState: FormActionState,
  formData: FormData,
): Promise<FormActionState> {
  const context = await adminContext();
  if ("error" in context) return { error: context.error };

  const kind = String(formData.get("kind") ?? "") as DeletableKind;
  const id = String(formData.get("id") ?? "");
  if (!["projects", "news_articles", "announcements", "events"].includes(kind)) {
    return { error: "Unknown content type." };
  }
  if (!/^[0-9a-f-]{36}$/i.test(id)) {
    return { error: "Choose a valid record." };
  }

  const { error } = await context.supabase.from(kind).delete().eq("id", id);
  if (error) return { error: contentError(error.message) };

  const publicPath =
    kind === "projects" ? "/projects" : kind === "news_articles" ? "/news" : kind === "events" ? "/events" : "/";
  revalidatePath("/admin");
  revalidatePath("/");
  revalidatePath(publicPath);
  revalidatePath(`/admin/${kind === "news_articles" ? "news" : kind}`);
  if (kind === "events") await wakeNotificationWorker();

  redirect(kind === "projects" ? "/admin/projects" : kind === "news_articles" ? "/admin/news" : kind === "events" ? "/admin/events" : "/admin/announcements");
}

export async function uploadMediaAction(
  _previousState: FormActionState,
  formData: FormData,
): Promise<FormActionState> {
  const context = await adminContext();
  if ("error" in context) return { error: context.error };

  const meta = mediaUploadMetaSchema.safeParse({
    title: formData.get("title"),
    altText: formData.get("altText") || "",
  });
  if (!meta.success) {
    return { error: meta.error.issues[0]?.message ?? "Enter a title for the file." };
  }

  const file = formData.get("file");
  if (!(file instanceof File) || file.size === 0) {
    return { error: "Choose an image file." };
  }
  if (file.size > MAX_UPLOAD_BYTES) {
    return { error: "The image must be 5 MB or smaller." };
  }
  if (!ALLOWED_IMAGE_TYPES.has(file.type)) {
    return { error: "Use a JPEG, PNG, WebP or GIF image." };
  }

  const extension = file.name.split(".").pop()?.toLowerCase().replace(/[^a-z0-9]/g, "") || "jpg";
  const path = `uploads/${crypto.randomUUID()}.${extension}`;
  if (!isSafeMediaObjectPath(path)) {
    return { error: "The image path is invalid." };
  }
  const { error: uploadError } = await context.supabase.storage
    .from("club-media")
    .upload(path, file, { contentType: file.type, upsert: false });

  if (uploadError) {
    return { error: "The image could not be uploaded. Check storage access and try again." };
  }

  const { error: insertError } = await context.supabase.from("media_assets").insert({
    bucket: "club-media",
    path,
    title: meta.data.title,
    alt_text: meta.data.altText,
    mime_type: file.type,
    size_bytes: file.size,
    uploaded_by: context.access.user.id,
  });

  if (insertError) {
    await context.supabase.storage.from("club-media").remove([path]);
    return { error: "The image record could not be saved." };
  }

  revalidatePath("/admin/media");
  const mediaUrl = mediaRouteUrl(path);
  if (!mediaUrl) {
    return { error: "The image path is invalid." };
  }
  return {
    message: `Image uploaded. Secure URL: ${mediaUrl}`,
  };
}
