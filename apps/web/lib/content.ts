import "server-only";

import type {
  AnnouncementRecord,
  EventRecord,
  NewsArticleRecord,
  ProjectRecord,
} from "@rotary/shared";
import { createSupabaseServerClient } from "@/lib/supabase/server";

async function publicClient() {
  try {
    return await createSupabaseServerClient();
  } catch {
    return null;
  }
}

const projectColumns =
  "id,slug,title,summary,body,category,location,project_date,image_url,status,visibility,featured,published_at,created_at,updated_at";
const newsColumns =
  "id,slug,title,summary,body,category,cover_image_url,status,visibility,published_at,created_at,updated_at";
const announcementColumns =
  "id,title,body,status,visibility,pinned,published_at,created_at,updated_at";
const eventColumns =
  "id,slug,title,description,location,starts_at,ends_at,status,visibility,published_at,created_at,updated_at";

export async function getPublishedProjects(): Promise<ProjectRecord[]> {
  const supabase = await publicClient();
  if (!supabase) return [];

  const { data, error } = await supabase
    .from("projects")
    .select(projectColumns)
    .eq("status", "published")
    .eq("visibility", "public")
    .order("published_at", { ascending: false })
    .limit(100);

  if (error) {
    console.warn("Published projects could not be loaded.", error.message);
    return [];
  }
  return (data ?? []) as ProjectRecord[];
}

export async function getPublishedProjectBySlug(
  slug: string,
): Promise<ProjectRecord | null> {
  const supabase = await publicClient();
  if (!supabase) return null;

  const { data, error } = await supabase
    .from("projects")
    .select(projectColumns)
    .eq("slug", slug)
    .eq("status", "published")
    .eq("visibility", "public")
    .maybeSingle();

  if (error) {
    console.warn("Published project could not be loaded.", error.message);
    return null;
  }
  return (data as ProjectRecord | null) ?? null;
}

export async function getPublishedNews(): Promise<NewsArticleRecord[]> {
  const supabase = await publicClient();
  if (!supabase) return [];

  const { data, error } = await supabase
    .from("news_articles")
    .select(newsColumns)
    .eq("status", "published")
    .eq("visibility", "public")
    .order("published_at", { ascending: false })
    .limit(100);

  if (error) {
    console.warn("Published news could not be loaded.", error.message);
    return [];
  }
  return (data ?? []) as NewsArticleRecord[];
}

export async function getPublishedNewsBySlug(
  slug: string,
): Promise<NewsArticleRecord | null> {
  const supabase = await publicClient();
  if (!supabase) return null;

  const { data, error } = await supabase
    .from("news_articles")
    .select(newsColumns)
    .eq("slug", slug)
    .eq("status", "published")
    .eq("visibility", "public")
    .maybeSingle();

  if (error) {
    console.warn("Published article could not be loaded.", error.message);
    return null;
  }
  return (data as NewsArticleRecord | null) ?? null;
}

export async function getPublishedEvents(): Promise<EventRecord[]> {
  const supabase = await publicClient();
  if (!supabase) return [];

  const { data, error } = await supabase
    .from("events")
    .select(eventColumns)
    .eq("status", "published")
    .eq("visibility", "public")
    .order("starts_at", { ascending: true })
    .limit(100);

  if (error) {
    console.warn("Published events could not be loaded.", error.message);
    return [];
  }
  return (data ?? []) as EventRecord[];
}

export async function getPublishedEventBySlug(
  slug: string,
): Promise<EventRecord | null> {
  const supabase = await publicClient();
  if (!supabase) return null;

  const { data, error } = await supabase
    .from("events")
    .select(eventColumns)
    .eq("slug", slug)
    .eq("status", "published")
    .eq("visibility", "public")
    .maybeSingle();

  if (error) {
    console.warn("Published event could not be loaded.", error.message);
    return null;
  }
  return (data as EventRecord | null) ?? null;
}

export async function getPublishedAnnouncements(): Promise<
  AnnouncementRecord[]
> {
  const supabase = await publicClient();
  if (!supabase) return [];

  const { data, error } = await supabase
    .from("announcements")
    .select(announcementColumns)
    .eq("status", "published")
    .eq("visibility", "public")
    .order("pinned", { ascending: false })
    .order("published_at", { ascending: false })
    .limit(50);

  if (error) {
    console.warn("Published announcements could not be loaded.", error.message);
    return [];
  }
  return (data ?? []) as AnnouncementRecord[];
}


export async function getMemberProjects(): Promise<ProjectRecord[]> {
  const supabase = await publicClient();
  if (!supabase) return [];

  const { data, error } = await supabase
    .from("projects")
    .select(projectColumns)
    .is("club_id", null)
    .eq("status", "published")
    .order("published_at", { ascending: false })
    .limit(100);

  if (error) {
    console.warn("Member projects could not be loaded.", error.message);
    return [];
  }
  return (data ?? []) as ProjectRecord[];
}

export async function getMemberProjectBySlug(
  slug: string,
): Promise<ProjectRecord | null> {
  const supabase = await publicClient();
  if (!supabase) return null;

  const { data, error } = await supabase
    .from("projects")
    .select(projectColumns)
    .eq("slug", slug)
    .is("club_id", null)
    .eq("status", "published")
    .maybeSingle();

  if (error) {
    console.warn("Member project could not be loaded.", error.message);
    return null;
  }
  return (data as ProjectRecord | null) ?? null;
}

export async function getMemberNews(): Promise<NewsArticleRecord[]> {
  const supabase = await publicClient();
  if (!supabase) return [];

  const { data, error } = await supabase
    .from("news_articles")
    .select(newsColumns)
    .is("club_id", null)
    .eq("status", "published")
    .order("published_at", { ascending: false })
    .limit(100);

  if (error) {
    console.warn("Member news could not be loaded.", error.message);
    return [];
  }
  return (data ?? []) as NewsArticleRecord[];
}

export async function getMemberNewsBySlug(
  slug: string,
): Promise<NewsArticleRecord | null> {
  const supabase = await publicClient();
  if (!supabase) return null;

  const { data, error } = await supabase
    .from("news_articles")
    .select(newsColumns)
    .eq("slug", slug)
    .is("club_id", null)
    .eq("status", "published")
    .maybeSingle();

  if (error) {
    console.warn("Member news article could not be loaded.", error.message);
    return null;
  }
  return (data as NewsArticleRecord | null) ?? null;
}

export async function getMemberAnnouncements(): Promise<AnnouncementRecord[]> {
  const supabase = await publicClient();
  if (!supabase) return [];

  const { data, error } = await supabase
    .from("announcements")
    .select(announcementColumns)
    .is("club_id", null)
    .eq("status", "published")
    .order("pinned", { ascending: false })
    .order("published_at", { ascending: false })
    .limit(50);

  if (error) {
    console.warn("Member announcements could not be loaded.", error.message);
    return [];
  }
  return (data ?? []) as AnnouncementRecord[];
}

export async function getMemberEvents(): Promise<EventRecord[]> {
  const supabase = await publicClient();
  if (!supabase) return [];

  const { data, error } = await supabase
    .from("events")
    .select(eventColumns)
    .is("club_id", null)
    .eq("status", "published")
    .order("starts_at", { ascending: true })
    .limit(100);

  if (error) {
    console.warn("Member events could not be loaded.", error.message);
    return [];
  }
  return (data ?? []) as EventRecord[];
}

export async function getMemberEventBySlug(
  slug: string,
): Promise<EventRecord | null> {
  const supabase = await publicClient();
  if (!supabase) return null;

  const { data, error } = await supabase
    .from("events")
    .select(eventColumns)
    .eq("slug", slug)
    .is("club_id", null)
    .eq("status", "published")
    .maybeSingle();

  if (error) {
    console.warn("Member event could not be loaded.", error.message);
    return null;
  }
  return (data as EventRecord | null) ?? null;
}

export async function getMemberDirectory(): Promise<
  { display_name: string; role: string; approved_at: string | null }[]
> {
  const supabase = await publicClient();
  if (!supabase) return [];

  const { data, error } = await supabase.rpc("list_member_directory");
  if (error) {
    console.warn("Member directory could not be loaded.", error.message);
    return [];
  }
  return (data ?? []) as { display_name: string; role: string; approved_at: string | null }[];
}

export function splitEventsByTime<T extends { starts_at: string }>(events: T[]) {
  const now = Date.now();
  return {
    upcoming: events.filter((event) => new Date(event.starts_at).getTime() >= now),
    past: events.filter((event) => new Date(event.starts_at).getTime() < now),
  };
}

export function formatClubDate(value: string | null) {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return new Intl.DateTimeFormat("en-NP", {
    dateStyle: "medium",
    timeZone: "Asia/Kathmandu",
  }).format(date);
}

export function formatClubDateTime(value: string | null) {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return new Intl.DateTimeFormat("en-NP", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "Asia/Kathmandu",
  }).format(date);
}
