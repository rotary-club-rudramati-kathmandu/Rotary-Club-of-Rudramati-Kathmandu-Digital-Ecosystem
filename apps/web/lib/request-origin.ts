/**
 * Same-origin validation for sensitive POST endpoints.
 *
 * The browser's `Origin` header is compared with the origins this server is
 * actually reachable at. Comparing it only with `new URL(request.url).origin`
 * is not reliable: a development server (and some proxies) rewrite the request
 * URL to a canonical host, so a genuine same-origin request from
 * `http://127.0.0.1:3001` can arrive with `request.url` set to
 * `http://localhost:3001`. That mismatch rejects the real user's request with
 * "Invalid request origin" and breaks invitation and recovery links.
 *
 * A request is trusted when its `Origin` is one of:
 * - the origin Next.js reports for the request,
 * - the origin built from the `Host`/`X-Forwarded-Proto` request headers, or
 * - the configured public site origin (`NEXT_PUBLIC_SITE_URL`).
 */

export type RequestOriginInput = {
  origin: string | null;
  host: string | null;
  forwardedProto?: string | null;
  requestUrl: string;
  siteUrl?: string | null;
};

const HTTP_PROTOCOLS = new Set(["http:", "https:"]);

export function normalizeOrigin(value: string | null | undefined) {
  if (!value) {
    return null;
  }

  try {
    const url = new URL(value);
    return HTTP_PROTOCOLS.has(url.protocol) ? url.origin : null;
  } catch {
    return null;
  }
}

function requestProtocol(requestUrl: string, forwardedProto?: string | null) {
  const forwarded = forwardedProto?.split(",")[0]?.trim().toLowerCase();
  if (forwarded === "http" || forwarded === "https") {
    return forwarded;
  }

  try {
    return new URL(requestUrl).protocol.replace(":", "");
  } catch {
    return null;
  }
}

export function getTrustedOrigins(input: RequestOriginInput) {
  const trusted = new Set<string>();

  const requestOrigin = normalizeOrigin(input.requestUrl);
  if (requestOrigin) {
    trusted.add(requestOrigin);
  }

  const protocol = requestProtocol(input.requestUrl, input.forwardedProto);
  const host = input.host?.trim();
  if (protocol && host && !host.includes("/") && !host.includes("\\")) {
    const hostOrigin = normalizeOrigin(`${protocol}://${host}`);
    if (hostOrigin) {
      trusted.add(hostOrigin);
    }
  }

  const siteOrigin = normalizeOrigin(input.siteUrl);
  if (siteOrigin) {
    trusted.add(siteOrigin);
  }

  return trusted;
}

export function isTrustedRequestOrigin(input: RequestOriginInput) {
  const origin = normalizeOrigin(input.origin);
  return origin !== null && getTrustedOrigins(input).has(origin);
}
