export type ContentStatus = "draft" | "published" | "archived";

type ExistingPublishState = {
  published_at?: string | null;
  created_by?: string | null;
  author_id?: string | null;
};

export function resolveContentWriteMetadata(args: {
  existing: ExistingPublishState | null;
  status: ContentStatus;
  actorId: string;
  nowIso: string;
  creatorField: "created_by";
}): { published_at: string | null; created_by: string };
export function resolveContentWriteMetadata(args: {
  existing: ExistingPublishState | null;
  status: ContentStatus;
  actorId: string;
  nowIso: string;
  creatorField: "author_id";
}): { published_at: string | null; author_id: string };
export function resolveContentWriteMetadata(args: {
  existing: ExistingPublishState | null;
  status: ContentStatus;
  actorId: string;
  nowIso: string;
  creatorField: "created_by" | "author_id";
}) {
  const existingPublishedAt = args.existing?.published_at ?? null;
  const existingCreator =
    args.creatorField === "author_id"
      ? args.existing?.author_id ?? null
      : args.existing?.created_by ?? null;

  const published_at =
    args.status === "published" ? existingPublishedAt ?? args.nowIso : existingPublishedAt;

  const creator = existingCreator ?? args.actorId;

  if (args.creatorField === "author_id") {
    return { published_at, author_id: creator };
  }
  return { published_at, created_by: creator };
}
