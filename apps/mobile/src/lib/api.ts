import type {
  AnnouncementRecord,
  EventRecord,
  MemberDirectoryEntry,
  NewsArticleRecord,
  ProjectRecord,
} from '@rotary/shared';
import { supabase } from './supabase';

async function unwrap<T>(
  promise: PromiseLike<{ data: unknown; error: { message: string } | null }>,
): Promise<T> {
  const { data, error } = await promise;
  if (error) throw new Error(error.message);
  return data as T;
}

export async function fetchPublishedProjects(): Promise<ProjectRecord[]> {
  return unwrap<ProjectRecord[]>(
    supabase
      .from('projects')
      .select('*')
      .eq('status', 'published')
      .order('published_at', { ascending: false })
      .limit(100),
  );
}

export async function fetchProjectBySlug(slug: string): Promise<ProjectRecord | null> {
  return unwrap<ProjectRecord | null>(
    supabase.from('projects').select('*').eq('slug', slug).eq('status', 'published').maybeSingle(),
  );
}

export async function fetchPublishedNews(): Promise<NewsArticleRecord[]> {
  return unwrap<NewsArticleRecord[]>(
    supabase
      .from('news_articles')
      .select('*')
      .eq('status', 'published')
      .order('published_at', { ascending: false })
      .limit(100),
  );
}

export async function fetchNewsBySlug(slug: string): Promise<NewsArticleRecord | null> {
  return unwrap<NewsArticleRecord | null>(
    supabase
      .from('news_articles')
      .select('*')
      .eq('slug', slug)
      .eq('status', 'published')
      .maybeSingle(),
  );
}

export async function fetchPublishedEvents(): Promise<EventRecord[]> {
  return unwrap<EventRecord[]>(
    supabase
      .from('events')
      .select('*')
      .eq('status', 'published')
      .order('starts_at', { ascending: true })
      .limit(100),
  );
}

export async function fetchEventBySlug(slug: string): Promise<EventRecord | null> {
  return unwrap<EventRecord | null>(
    supabase.from('events').select('*').eq('slug', slug).eq('status', 'published').maybeSingle(),
  );
}

export async function fetchPublishedAnnouncements(): Promise<AnnouncementRecord[]> {
  return unwrap<AnnouncementRecord[]>(
    supabase
      .from('announcements')
      .select('*')
      .eq('status', 'published')
      .order('pinned', { ascending: false })
      .order('published_at', { ascending: false })
      .limit(50),
  );
}

export async function fetchMemberDirectory(): Promise<MemberDirectoryEntry[]> {
  return unwrap<MemberDirectoryEntry[]>(supabase.rpc('list_member_directory'));
}

export function isOfflineError(error: unknown) {
  const message = error instanceof Error ? error.message.toLowerCase() : String(error).toLowerCase();
  return (
    message.includes('network request failed') ||
    message.includes('failed to fetch') ||
    message.includes('networkerror') ||
    message.includes('load failed')
  );
}

export function formatDate(value: string | null | undefined) {
  if (!value) return '';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  return new Intl.DateTimeFormat('en-NP', {
    dateStyle: 'medium',
    timeZone: 'Asia/Kathmandu',
  }).format(date);
}

export function formatDateTime(value: string | null | undefined) {
  if (!value) return '';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  return new Intl.DateTimeFormat('en-NP', {
    dateStyle: 'medium',
    timeStyle: 'short',
    timeZone: 'Asia/Kathmandu',
  }).format(date);
}

export function splitEventsByTime<T extends { starts_at: string }>(events: T[]) {
  const now = Date.now();
  return {
    upcoming: events.filter((event) => new Date(event.starts_at).getTime() >= now),
    past: events.filter((event) => new Date(event.starts_at).getTime() < now),
  };
}

export function relativeTime(value: string | null | undefined) {
  if (!value) return '';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  const diffMs = Date.now() - date.getTime();
  const hours = Math.round(diffMs / 3600000);
  if (hours < 1) return 'Just now';
  if (hours < 24) return `${hours}h ago`;
  const days = Math.round(hours / 24);
  if (days < 7) return `${days}d ago`;
  return formatDate(value);
}
