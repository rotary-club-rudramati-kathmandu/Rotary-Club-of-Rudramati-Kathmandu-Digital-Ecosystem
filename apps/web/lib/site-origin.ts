const LOOPBACK_HOSTS = new Set(["localhost", "127.0.0.1", "[::1]"]);

const PRODUCTION_BUILD_PHASE = "phase-production-build";

type DeploymentEnvironment = {
  NODE_ENV?: string;
  NEXT_PHASE?: string;
};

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

export function isLoopbackHost(url: URL) {
  return LOOPBACK_HOSTS.has(url.hostname) || url.hostname.endsWith(".localhost");
}

export function isPublicHttpsOrigin(url: URL) {
  return url.protocol === "https:" && !isLoopbackHost(url);
}
