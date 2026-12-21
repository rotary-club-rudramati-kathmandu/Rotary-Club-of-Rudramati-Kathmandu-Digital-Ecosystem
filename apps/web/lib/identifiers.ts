const CANONICAL_UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

// Shared application-boundary validation for canonical UUID strings. It is
// intentionally stricter than PostgreSQL's uuid input parser, which accepts
// several non-canonical forms and otherwise exposes 22P02 cast errors.
export function isCanonicalUuid(value: string | null | undefined): value is string {
  return typeof value === "string" && CANONICAL_UUID.test(value);
}
