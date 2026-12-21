import { connection } from "next/server";
import { NextResponse } from "next/server";
import { getMembershipAccess } from "@/lib/membership";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export async function GET() {
  await connection();
  const access = await getMembershipAccess();
  if (
    access.kind !== "active" ||
    (access.profile.role !== "admin" && access.profile.role !== "super_admin")
  ) {
    return NextResponse.json({ error: "not_authorized" }, { status: 403 });
  }

  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase
    .from("media_assets")
    .select("id,title,alt_text,bucket,path,mime_type,size_bytes,created_at")
    .order("created_at", { ascending: false })
    .limit(100);

  if (error) {
    return NextResponse.json({ error: "load_failed" }, { status: 500 });
  }

  const assets = (data ?? []).map((asset) => ({
    ...asset,
    publicUrl: supabase.storage.from(asset.bucket).getPublicUrl(asset.path).data.publicUrl,
  }));

  return NextResponse.json({ assets });
}
