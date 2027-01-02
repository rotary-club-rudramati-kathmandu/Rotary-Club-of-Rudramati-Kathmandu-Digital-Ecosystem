export type ActiveRole = "super_admin" | "admin" | "member";

export function defaultDashboardForRole(role: ActiveRole): string {
  if (role === "admin" || role === "super_admin") return "/admin";
  return "/member";
}

type InternalPath = {
  pathname: string;
  search: string;
  hash: string;
};

/**
 * Parse an untrusted `next` value into a normalized internal path. Percent-encoded
 * letters are decoded by URL before any role or route comparison, so encoded
 * admin paths cannot bypass authorization via raw-string checks.
 */
function parseInternalPath(value: unknown): InternalPath | null {
  if (typeof value !== "string") return null;
  const raw = value.trim();
  if (!raw.startsWith("/") || raw.startsWith("//")) return null;
  // Encoded slashes/backslashes/dots would smuggle path boundaries or traversal.
  if (/%2f|%5c|%2e/i.test(raw)) return null;
  if (/[\\\0\r\n]/.test(raw) || /[\u0000-\u001f\u007f]/.test(raw)) return null;

  try {
    const url = new URL(raw, "https://local.invalid");
    if (url.origin !== "https://local.invalid") return null;
    if (url.username || url.password) return null;

    let pathname = url.pathname;
    try {
      pathname = decodeURIComponent(pathname);
    } catch {
      return null;
    }
    if (!pathname.startsWith("/") || pathname.startsWith("//")) return null;
    if (/[\\\0]/.test(pathname) || /[\u0000-\u001f\u007f]/.test(pathname)) return null;
    // Reject any path segment that normalizes to . or .. (should not appear after URL parsing, but be explicit).
    if (pathname.split("/").some((seg) => seg === "." || seg === "..")) return null;

    return { pathname, search: url.search, hash: url.hash };
  } catch {
    return null;
  }
}

export function sanitizeInternalRedirectPath(value: unknown): string | null {
  const parsed = parseInternalPath(value);
  if (!parsed) return null;
  return `${parsed.pathname}${parsed.search}${parsed.hash}`;
}

const BLOCKED_POST_LOGIN_PATHS = new Set([
  "/login",
  "/accept-invitation",
  "/reset-password",
  "/forgot-password",
  "/auth/callback",
  "/auth/complete-session",
  "/pending-approval",
  "/membership-unavailable",
  "/access-denied",
]);

export function isRedirectAllowedForRole(
  path: string,
  role: ActiveRole,
): boolean {
  const parsed = parseInternalPath(path);
  if (!parsed) return false;

  const pathname = parsed.pathname.toLowerCase();
  const firstSegment = pathname.split("/")[1];

  if (firstSegment === "admin") {
    return role === "admin" || role === "super_admin";
  }

  // Auth, setup, and status pages must never become post-login landing targets.
  const cleanPathname = pathname.replace(/\/$/, "");
  for (const blocked of BLOCKED_POST_LOGIN_PATHS) {
    if (
      cleanPathname === blocked ||
      cleanPathname.startsWith(`${blocked}/`)
    ) {
      return false;
    }
  }

  return true;
}

export function resolvePostLoginDestination(input: {
  role: ActiveRole;
  requestedNext?: unknown;
}): string {
  const next = sanitizeInternalRedirectPath(input.requestedNext);
  if (next && isRedirectAllowedForRole(next, input.role)) return next;
  return defaultDashboardForRole(input.role);
}
