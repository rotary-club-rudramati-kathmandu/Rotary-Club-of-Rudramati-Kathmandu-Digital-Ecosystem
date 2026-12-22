export const contentStatuses = ["draft", "published", "archived"] as const;
export const contentVisibilities = ["public", "members"] as const;

export type ContentStatus = (typeof contentStatuses)[number];
export type ContentVisibility = (typeof contentVisibilities)[number];

export type ProjectRecord = {
  id: string;
  slug: string;
  title: string;
  summary: string;
  body: string;
  category: string;
  location: string | null;
  project_date: string | null;
  image_url: string | null;
  status: ContentStatus;
  visibility: ContentVisibility;
  featured: boolean;
  club_id: string | null;
  published_at: string | null;
  created_at: string;
  updated_at: string;
};

export type NewsArticleRecord = {
  id: string;
  slug: string;
  title: string;
  summary: string;
  body: string;
  category: string;
  cover_image_url: string | null;
  club_id: string | null;
  status: ContentStatus;
  visibility: ContentVisibility;
  published_at: string | null;
  created_at: string;
  updated_at: string;
};

export type AnnouncementRecord = {
  id: string;
  title: string;
  body: string;
  status: ContentStatus;
  visibility: ContentVisibility;
  pinned: boolean;
  club_id: string | null;
  published_at: string | null;
  created_at: string;
  updated_at: string;
};

export type EventRecord = {
  id: string;
  slug: string;
  title: string;
  description: string;
  location: string | null;
  club_id: string | null;
  starts_at: string;
  ends_at: string | null;
  status: ContentStatus;
  visibility: ContentVisibility;
  published_at: string | null;
  created_at: string;
  updated_at: string;
};

export type MediaAssetRecord = {
  id: string;
  bucket: string;
  path: string;
  title: string;
  alt_text: string;
  mime_type: string;
  club_id: string | null;
  size_bytes: number;
  created_at: string;
};

export type MemberDirectoryEntry = {
  display_name: string;
  role: "member" | "admin" | "super_admin";
  approved_at: string | null;
};

export function slugify(value: string) {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 120);
}
