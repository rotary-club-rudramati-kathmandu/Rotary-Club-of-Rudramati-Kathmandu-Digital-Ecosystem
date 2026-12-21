export const MEDIA_BUCKET = "club-media";
export const MEDIA_SIGNED_URL_TTL_SECONDS = 60;

const SAFE_CLUB_SEGMENT = "[A-Za-z0-9][A-Za-z0-9._-]*";
const SAFE_PATH_PATTERN = new RegExp(
  `^(?:clubs/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}(?:/${SAFE_CLUB_SEGMENT})+|uploads/${SAFE_CLUB_SEGMENT})$`,
  "i",
);

// Rejects raw backslashes, percent-encoding, dot segments, empty segments and
// any other non-canonical object name before a path is used for routing,
// Storage operations, signing or database records.
export function isSafeMediaObjectPath(path: string | null | undefined): path is string {
  if (typeof path !== "string" || path.length === 0 || path.length > 512) return false;
  if (!SAFE_PATH_PATTERN.test(path)) return false;
  const segments = path.split("/");
  return segments.every(
    (segment) =>
      segment.length > 0 &&
      segment !== "." &&
      segment !== ".." &&
      !segment.includes("\\") &&
      !segment.includes("%") &&
      !segment.includes("//"),
  );
}

export function mediaRouteUrl(path: string): string | null {
  if (!isSafeMediaObjectPath(path)) return null;
  return `/api/media/${path.split("/").map((segment) => encodeURIComponent(segment)).join("/")}`;
}

const LEGACY_PUBLIC_MARKERS = [
  "/storage/v1/object/public/club-media/",
  "/object/public/club-media/",
];

export function legacyPublicMediaPath(url: string): string | null {
  const value = url.trim();
  for (const marker of LEGACY_PUBLIC_MARKERS) {
    const index = value.indexOf(marker);
    if (index !== -1) {
      const rawPath = value.slice(index + marker.length).split(/[?#]/, 1)[0] ?? "";
      let decoded: string;
      try {
        decoded = decodeURIComponent(rawPath);
      } catch {
        return null;
      }
      return isSafeMediaObjectPath(decoded) ? decoded : null;
    }
  }
  return null;
}

// Converts stored legacy public bucket URLs into the stable authenticated
// portal media route. Non-bucket external URLs are preserved. A malformed
// legacy bucket URL is rejected so it can never render as a broken public URL.
export function resolveMediaSrc(src: string | null | undefined): string | null {
  if (typeof src !== "string") return null;
  const value = src.trim();
  if (!value) return null;

  if (value.startsWith("/api/media/")) {
    const path = value.slice("/api/media/".length);
    return isSafeMediaObjectPath(path) ? value : null;
  }

  if (
    value.includes("/storage/v1/object/public/club-media/") ||
    value.startsWith("/object/public/club-media/")
  ) {
    const legacyPath = legacyPublicMediaPath(value);
    return legacyPath ? mediaRouteUrl(legacyPath) : null;
  }

  if (value.startsWith("/")) return value;
  if (/^https?:\/\//i.test(value)) return value;
  return null;
}

export const MEDIA_EXPIRATION_NOTE =
  `Media URLs use the portal route, which checks access and issues a Storage signed URL that expires after ${MEDIA_SIGNED_URL_TTL_SECONDS} seconds. Each page load or image request renews access.`;