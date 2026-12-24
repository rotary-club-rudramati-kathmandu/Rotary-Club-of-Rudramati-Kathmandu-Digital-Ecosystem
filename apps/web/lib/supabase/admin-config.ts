export type SupabaseServiceConfigurationCheck =
  | { ok: true }
  | {
      ok: false;
      code:
        | "missing_url"
        | "missing_key"
        | "invalid_url"
        | "wrong_key_role"
        | "project_mismatch";
      error: string;
    };

function decodeJwtPayload(token: string): Record<string, unknown> | null {
  const parts = token.split(".");
  if (parts.length !== 3) return null;
  try {
    const payload = JSON.parse(
      Buffer.from(parts[1], "base64url").toString("utf8"),
    ) as unknown;
    return payload && typeof payload === "object"
      ? (payload as Record<string, unknown>)
      : null;
  } catch {
    return null;
  }
}

function projectRefFromUrl(url: string): string | null {
  try {
    const hostname = new URL(url).hostname.toLowerCase();
    const match = hostname.match(/^([a-z0-9]{20})\.supabase\.co$/);
    return match?.[1] ?? null;
  } catch {
    return null;
  }
}

/**
 * Safe diagnostic for the server-only Supabase admin client.
 *
 * It never reads or returns secret values. For legacy JWT keys it checks the
 * role and project reference claims; for new secret keys it accepts the
 * `sb_secret_` prefix. This turns a 401 credential/project mismatch into a
 * clear configuration error before an invitation is created.
 */
export function inspectSupabaseServiceConfiguration(input: {
  url: string | undefined;
  serviceRoleKey: string | undefined;
}): SupabaseServiceConfigurationCheck {
  const url = input.url?.trim();
  const key = input.serviceRoleKey?.trim();

  if (!url) {
    return {
      ok: false,
      code: "missing_url",
      error: "NEXT_PUBLIC_SUPABASE_URL is not configured.",
    };
  }
  if (!key) {
    return {
      ok: false,
      code: "missing_key",
      error: "SUPABASE_SERVICE_ROLE_KEY is not configured.",
    };
  }

  let parsedUrl: URL;
  try {
    parsedUrl = new URL(url);
  } catch {
    return {
      ok: false,
      code: "invalid_url",
      error: "NEXT_PUBLIC_SUPABASE_URL is not a valid URL.",
    };
  }
  if (parsedUrl.protocol !== "https:" && parsedUrl.protocol !== "http:") {
    return {
      ok: false,
      code: "invalid_url",
      error: "NEXT_PUBLIC_SUPABASE_URL must use HTTP or HTTPS.",
    };
  }

  if (key.startsWith("sb_publishable_")) {
    return {
      ok: false,
      code: "wrong_key_role",
      error: "A publishable key cannot be used for server-side administrative operations.",
    };
  }

  if (key.startsWith("sb_secret_")) {
    return { ok: true };
  }

  if (key.startsWith("eyJ")) {
    const payload = decodeJwtPayload(key);
    if (!payload) {
      return {
        ok: false,
        code: "wrong_key_role",
        error: "The Supabase service key could not be validated.",
      };
    }
    if (payload.role !== "service_role") {
      return {
        ok: false,
        code: "wrong_key_role",
        error: "SUPABASE_SERVICE_ROLE_KEY is not a service-role key for the configured Supabase project.",
      };
    }
    const urlProjectRef = projectRefFromUrl(url);
    const keyProjectRef = typeof payload.ref === "string" ? payload.ref : null;
    if (urlProjectRef && keyProjectRef && urlProjectRef !== keyProjectRef) {
      return {
        ok: false,
        code: "project_mismatch",
        error: "SUPABASE_SERVICE_ROLE_KEY belongs to a different Supabase project than NEXT_PUBLIC_SUPABASE_URL.",
      };
    }
    return { ok: true };
  }

  return {
    ok: false,
    code: "wrong_key_role",
    error: "SUPABASE_SERVICE_ROLE_KEY is not a recognized service-role key.",
  };
}
