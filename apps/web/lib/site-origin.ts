const LOOPBACK_HOSTS = new Set(["localhost", "127.0.0.1", "[::1]"]);

const LOCAL_PREVIEW_NEXTJS_ENV = "development";
const PRODUCTION_BUILD_PHASE = "phase-production-build";

type DeploymentEnvironment = {
  NODE_ENV?: string;
  NEXT_PHASE?: string;
  NEXTJS_ENV?: string;
};

/**
 * OpenNext copies Worker string bindings into `process.env` before importing
 * the Next.js handler. `NEXTJS_ENV=development` is supplied by `.dev.vars`
 * during a Wrangler local preview and is not deployed with the Worker, so its
 * presence distinguishes the local preview from a production deployment.
 */
export function isLocalOpenNextPreview(
  env: DeploymentEnvironment = process.env,
) {
  return env.NEXTJS_ENV === LOCAL_PREVIEW_NEXTJS_ENV;
}

/**
 * Production deployments must use a public HTTPS site URL. Local production
 * builds may use a loopback URL, and the Wrangler preview is identified by
 * OpenNext's development environment binding.
 */
export function requiresPublicSiteOrigin(
  env: DeploymentEnvironment = process.env,
) {
  return (
    env.NODE_ENV === "production" &&
    env.NEXT_PHASE !== PRODUCTION_BUILD_PHASE &&
    !isLocalOpenNextPreview(env)
  );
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
