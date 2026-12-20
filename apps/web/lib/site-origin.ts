import { isIP } from "node:net";

const LOOPBACK_HOSTS = new Set(["localhost", "localhost.localdomain"]);
const NON_PUBLIC_HOSTNAME_SUFFIXES = [
  ".localhost",
  ".local",
  ".internal",
  ".home.arpa",
];
const NON_PUBLIC_IPV4_RANGES: Array<readonly [string, number]> = [
  ["0.0.0.0", 8],
  ["10.0.0.0", 8],
  ["100.64.0.0", 10],
  ["127.0.0.0", 8],
  ["169.254.0.0", 16],
  ["172.16.0.0", 12],
  ["192.0.0.0", 24],
  ["192.0.2.0", 24],
  ["192.168.0.0", 16],
  ["198.18.0.0", 15],
  ["198.51.100.0", 24],
  ["203.0.113.0", 24],
  ["224.0.0.0", 4],
  ["240.0.0.0", 4],
];
const DEVELOPMENT_SITE_ORIGIN = "http://127.0.0.1:3000";
const PRODUCTION_BUILD_PHASE = "phase-production-build";

type DeploymentEnvironment = {
  NODE_ENV?: string;
  NEXT_PHASE?: string;
};

type ResolveSiteOriginOptions = {
  allowDevelopmentFallback?: boolean;
};

export type SiteOriginResolution =
  | { ok: true; url: URL; origin: string }
  | {
      ok: false;
      url: null;
      origin: null;
      code: "missing" | "malformed" | "insecure";
      message: string;
    };

export type ActionSiteOriginResolution =
  | { ok: true; origin: string }
  | { ok: false; error: string };

const ACTION_SITE_ORIGIN_ERROR =
  "The public site URL is not configured correctly. Contact the system administrator.";

/**
 * Deployed production runtimes must use a public HTTPS site URL. Local
 * production builds (`next build`) may use a loopback URL so metadata/sitemap
 * generation can run without production secrets. Development servers do not
 * require a public origin.
 */
export function requiresPublicSiteOrigin(
  env: DeploymentEnvironment = process.env,
) {
  return env.NODE_ENV === "production" && env.NEXT_PHASE !== PRODUCTION_BUILD_PHASE;
}

/**
 * Parse the configured canonical site URL. A missing value is allowed so local
 * builds and CI can run without production configuration; a malformed value is
 * a configuration error and should fail loudly.
 */
export function parseConfiguredSiteUrl(
  raw = process.env.NEXT_PUBLIC_SITE_URL,
): URL | undefined {
  const value = raw?.trim();
  if (!value) {
    return undefined;
  }

  let url: URL;
  try {
    url = new URL(value);
  } catch {
    throw new Error("NEXT_PUBLIC_SITE_URL must be an absolute URL.");
  }

  if (url.protocol !== "https:" && url.protocol !== "http:") {
    throw new Error("NEXT_PUBLIC_SITE_URL must use http or https.");
  }

  return url;
}

/**
 * Resolve the configured origin with one set of rules shared by auth actions
 * and metadata routes. Deployed production runtimes require a public HTTPS
 * origin and never fall back to localhost.
 */
export function resolveSiteOrigin(
  raw: string | null | undefined = process.env.NEXT_PUBLIC_SITE_URL,
  env: DeploymentEnvironment = process.env,
  options: ResolveSiteOriginOptions = {},
): SiteOriginResolution {
  const requirePublicOrigin = requiresPublicSiteOrigin(env);
  const allowDevelopmentFallback = options.allowDevelopmentFallback ?? true;
  const configuredValue = raw?.trim();
  const siteUrl =
    configuredValue ||
    (requirePublicOrigin || !allowDevelopmentFallback
      ? ""
      : DEVELOPMENT_SITE_ORIGIN);

  if (!siteUrl) {
    return {
      ok: false,
      url: null,
      origin: null,
      code: "missing",
      message: "NEXT_PUBLIC_SITE_URL must be configured in production.",
    };
  }

  let parsedUrl: URL | undefined;
  try {
    parsedUrl = parseConfiguredSiteUrl(siteUrl);
  } catch (error) {
    return {
      ok: false,
      url: null,
      origin: null,
      code: "malformed",
      message:
        error instanceof Error
          ? error.message
          : "NEXT_PUBLIC_SITE_URL must be an absolute URL.",
    };
  }

  if (!parsedUrl) {
    return {
      ok: false,
      url: null,
      origin: null,
      code: "missing",
      message: "NEXT_PUBLIC_SITE_URL must be configured in production.",
    };
  }

  if (requirePublicOrigin && !isPublicHttpsOrigin(parsedUrl)) {
    return {
      ok: false,
      url: null,
      origin: null,
      code: "insecure",
      message: "NEXT_PUBLIC_SITE_URL must use a public HTTPS origin in production.",
    };
  }

  return { ok: true, url: parsedUrl, origin: parsedUrl.origin };
}

export function resolveActionSiteOrigin(
  raw: string | null | undefined = process.env.NEXT_PUBLIC_SITE_URL,
  env: DeploymentEnvironment = process.env,
): ActionSiteOriginResolution {
  const resolved = resolveSiteOrigin(raw, env, {
    allowDevelopmentFallback: true,
  });

  if (!resolved.ok) {
    return { ok: false, error: ACTION_SITE_ORIGIN_ERROR };
  }

  return { ok: true, origin: resolved.origin };
}

/**
 * Metadata/SEO routes treat a missing origin as optional during local builds
 * and development, but deployed production runtimes fail loudly instead of
 * silently omitting or emitting insecure canonical URLs.
 */
export function resolveMetadataSiteUrl(
  raw: string | null | undefined = process.env.NEXT_PUBLIC_SITE_URL,
  env: DeploymentEnvironment = process.env,
): URL | undefined {
  const resolved = resolveSiteOrigin(raw, env, {
    allowDevelopmentFallback: false,
  });

  if (resolved.ok) {
    return resolved.url;
  }

  if (requiresPublicSiteOrigin(env) || resolved.code !== "missing") {
    throw new Error(resolved.message);
  }

  return undefined;
}

export function buildAuthCallbackUrl(
  origin: string,
  params: Record<string, string> = {},
) {
  const callbackUrl = new URL("/auth/callback", origin);
  for (const [key, value] of Object.entries(params)) {
    callbackUrl.searchParams.set(key, value);
  }
  return callbackUrl.toString();
}

function normalizeHostname(hostname: string) {
  const lower = hostname.toLowerCase();
  const unbracketed =
    lower.startsWith("[") && lower.endsWith("]") ? lower.slice(1, -1) : lower;

  if (!unbracketed.endsWith(".")) {
    return unbracketed;
  }

  const withoutTrailingDot = unbracketed.slice(0, -1);
  return withoutTrailingDot.endsWith(".") ? null : withoutTrailingDot;
}

function parseIpv4(address: string) {
  const octets = address.split(".").map(Number);
  if (
    octets.length !== 4 ||
    octets.some(
      (octet) => !Number.isInteger(octet) || octet < 0 || octet > 255,
    )
  ) {
    return null;
  }

  return (
    (((octets[0] << 24) >>> 0) +
      (octets[1] << 16) +
      (octets[2] << 8) +
      octets[3]) >>>
    0
  );
}

function isInIpv4Range(address: number, base: string, prefixLength: number) {
  const baseAddress = parseIpv4(base);
  if (baseAddress === null) {
    return false;
  }

  const mask =
    prefixLength === 0 ? 0 : (0xffffffff << (32 - prefixLength)) >>> 0;
  return ((address & mask) >>> 0) === ((baseAddress & mask) >>> 0);
}

function isNonPublicIpv4(address: number) {
  return NON_PUBLIC_IPV4_RANGES.some(([base, prefixLength]) =>
    isInIpv4Range(address, base, prefixLength),
  );
}

function parseIpv6Groups(address: string) {
  const halves = address.split("::");
  if (halves.length > 2) {
    return null;
  }

  const head = halves[0] ? halves[0].split(":") : [];
  const tail = halves.length === 2 && halves[1] ? halves[1].split(":") : [];
  const missing = 8 - head.length - tail.length;
  if (missing < 0) {
    return null;
  }

  const groups = [
    ...head,
    ...Array.from({ length: missing }, () => "0"),
    ...tail,
  ].map((group) => Number.parseInt(group, 16));

  return groups.every(
    (group) => Number.isInteger(group) && group >= 0 && group <= 0xffff,
  )
    ? groups
    : null;
}

function isNonPublicIpv6(groups: number[]) {
  const allZero = (values: number[]) => values.every((value) => value === 0);
  const first = groups[0];

  if (allZero(groups) || (allZero(groups.slice(0, 7)) && groups[7] === 1)) {
    return true;
  }

  if ((first & 0xfe00) === 0xfc00 || (first & 0xffc0) === 0xfe80) {
    return true;
  }

  if ((first & 0xffc0) === 0xfec0 || (first & 0xff00) === 0xff00) {
    return true;
  }

  if (first === 0x2001 && groups[1] === 0x0db8) {
    return true;
  }

  const mappedIpv4 =
    (allZero(groups.slice(0, 5)) && groups[5] === 0xffff) ||
    (allZero(groups.slice(0, 4)) && groups[4] === 0xffff && groups[5] === 0) ||
    allZero(groups.slice(0, 6));

  if (mappedIpv4) {
    const embedded = (((groups[6] << 16) >>> 0) + groups[7]) >>> 0;
    return isNonPublicIpv4(embedded);
  }

  return false;
}

function isNonPublicIpAddress(hostname: string) {
  const version = isIP(hostname);

  if (version === 4) {
    const address = parseIpv4(hostname);
    return address === null || isNonPublicIpv4(address);
  }

  if (version === 6) {
    const groups = parseIpv6Groups(hostname);
    return groups === null || isNonPublicIpv6(groups);
  }

  return false;
}

/**
 * Loopback-equivalent host check used by production origin validation. It
 * includes reserved local DNS names and non-public IP literals so a misconfigured
 * site URL cannot emit loopback callbacks or canonical URLs.
 */
export function isLoopbackHost(url: URL) {
  const hostname = normalizeHostname(url.hostname);
  if (!hostname) {
    return true;
  }

  return (
    LOOPBACK_HOSTS.has(hostname) ||
    NON_PUBLIC_HOSTNAME_SUFFIXES.some((suffix) => hostname.endsWith(suffix)) ||
    isNonPublicIpAddress(hostname)
  );
}

export function isPublicHttpsOrigin(url: URL) {
  return url.protocol === "https:" && !isLoopbackHost(url);
}
