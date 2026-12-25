import { connection } from "next/server";
import { NextResponse } from "next/server";
import { mediaRouteUrl } from "@/lib/media";
import { getMembershipAccess } from "@/lib/membership";
import { createSupabaseServerClient } from "@/lib/supabase/server";

const PRIVATE_HEADERS = {
  "Cache-Control": "private, no-store",
  "Referrer-Policy": "no-referrer",
  "X-Content-Type-Options": "nosniff",
};

function privateJson(body: unknown, status = 200) {
  return NextResponse.json(body, { status, headers: PRIVATE_HEADERS });
}

export async function GET() {
  await connection();
  const access = await getMembershipAccess();
  if (
    access.kind !== "active" ||
    (access.profile.role !== "admin" && access.profile.role !== "super_admin")
  ) {
    return privateJson({ error: "not_authorized" }, 403);
  }

  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase
    .from("media_assets")
    .select("id,title,alt_text,bucket,path,mime_type,size_bytes,created_at")
    .order("created_at", { ascending: false })
    .limit(100);

  if (error) {
    return privateJson({ error: "load_failed" }, 500);
  }

  const assets = (data ?? []).map((asset) => ({
    ...asset,
    mediaUrl: mediaRouteUrl(asset.path) ?? "",
  }));

  return privateJson({ assets });
}
