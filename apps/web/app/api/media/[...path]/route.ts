import { isSafeMediaObjectPath, MEDIA_BUCKET, MEDIA_SIGNED_URL_TTL_SECONDS } from "@/lib/media";
import { createSupabaseServerClient } from "@/lib/supabase/server";

const PRIVATE_HEADERS = {
  "Cache-Control": "private, no-store",
  "Referrer-Policy": "no-referrer",
  "X-Content-Type-Options": "nosniff",
};

function notFound() {
  // Every invalid, unauthorized, cross-club, inactive, revoked or missing
  // object returns the same response so the route does not reveal existence.
  return new Response("Not found", { status: 404, headers: PRIVATE_HEADERS });
}

export async function GET(
  _request: Request,
  context: { params: Promise<{ path: string[] }> },
) {
  const { path } = await context.params;
  const segments = Array.isArray(path) ? path : [];
  if (
    segments.length === 0 ||
    segments.some(
      (segment) =>
        typeof segment !== "string" ||
        segment.length === 0 ||
        segment === "." ||
        segment === ".." ||
        segment.includes("\\") ||
        segment.includes("%") ||
        segment.includes("/"),
    )
  ) {
    return notFound();
  }

  const objectPath = segments.join("/");
  if (!isSafeMediaObjectPath(objectPath)) return notFound();

  const supabase = await createSupabaseServerClient();
  // The user's session (or the anon key when signed out) is used. Storage RLS
  // authorizes the signed URL request; no service-role client is used here.
  const { data, error } = await supabase.storage
    .from(MEDIA_BUCKET)
    .createSignedUrl(objectPath, MEDIA_SIGNED_URL_TTL_SECONDS);

  if (error || !data?.signedUrl) return notFound();

  return new Response(null, {
    status: 307,
    headers: {
      Location: data.signedUrl,
      ...PRIVATE_HEADERS,
    },
  });
}