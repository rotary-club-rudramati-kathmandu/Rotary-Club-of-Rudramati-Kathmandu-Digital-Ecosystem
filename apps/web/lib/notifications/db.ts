export type DbError = {
  message?: string;
  code?: string;
  details?: string;
} | null;

type QueryResult<T = unknown> = PromiseLike<{ data: T; error: DbError }>;

export interface NotificationQueryBuilder
  extends PromiseLike<{ data: unknown; error: DbError }> {
  select(columns?: string): NotificationQueryBuilder;
  insert(values: unknown): NotificationQueryBuilder;
  upsert(
    values: unknown,
    options?: { onConflict?: string; ignoreDuplicates?: boolean },
  ): NotificationQueryBuilder;
  update(values: unknown): NotificationQueryBuilder;
  delete(): NotificationQueryBuilder;
  eq(column: string, value: unknown): NotificationQueryBuilder;
  in(column: string, values: unknown[]): NotificationQueryBuilder;
  order(column: string, options?: { ascending?: boolean }): NotificationQueryBuilder;
  limit(count: number): NotificationQueryBuilder;
  maybeSingle(): QueryResult;
  single(): QueryResult;
}

export interface NotificationDb {
  from(table: string): NotificationQueryBuilder;
  rpc(
    name: string,
    params?: Record<string, unknown>,
  ): PromiseLike<{ data: unknown; error: DbError }>;
}

export function asNotificationDb(client: unknown) {
  return client as NotificationDb;
}

export function isMissingNotificationSchema(error: DbError) {
  if (!error) return false;
  const code = error.code ?? "";
  const message = error.message ?? "";
  if (code === "42P01" || code === "PGRST205") return true;
  return (
    /email_notification|email_suppressions|claim_email_notification/i.test(message) &&
    /not find|does not exist|schema cache|relation/i.test(message)
  );
}
