import type { Metadata } from "next";
import { connection } from "next/server";
import { MediaUploadForm } from "@/components/admin/content-forms";
import { AdminAlert } from "@/components/admin/admin-alert";
import { AdminEmptyState } from "@/components/admin/admin-empty-state";
import { AdminPageHeader } from "@/components/admin/admin-page-header";
import { AdminSection } from "@/components/admin/admin-section";
import { MediaLibraryGrid } from "@/components/admin/media-library";
import { requireActiveAdmin } from "@/lib/admin-access";
import { mediaRouteUrl, MEDIA_EXPIRATION_NOTE } from "@/lib/media";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import type { MediaAssetRecord } from "@rotary/shared";

export const metadata: Metadata = {
  title: "Media library",
  robots: { index: false, follow: false },
};

export const instant = false;

export default async function AdminMediaPage() {
  return await Content();
}

async function Content() {
  await connection();
  await requireActiveAdmin();
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase
    .from("media_assets")
    .select("id,title,alt_text,bucket,path,mime_type,size_bytes,created_at")
    .order("created_at", { ascending: false })
    .limit(100);
  const assets = (data ?? []) as MediaAssetRecord[];

  const withUrls = assets.map((asset) => ({
    ...asset,
    mediaUrl: mediaRouteUrl(asset.path) ?? "",
  }));

  return (
    <main id="main" className="mx-auto w-full max-w-7xl px-4 py-8 lg:px-8 lg:py-10">
      <AdminPageHeader
        eyebrow="Club operations"
        title="Media library"
        description="Upload images to private Supabase Storage and reuse them across projects, news, events and announcements. Only administrators can upload."
        action={<span className="inline-flex items-center rounded-full bg-surface px-3 py-1 text-[12px] font-semibold text-royal">{withUrls.length} image{withUrls.length === 1 ? "" : "s"}</span>}
      />

      {error ? (
        <div className="mb-6">
          <AdminAlert>Media records could not be loaded. Check your administrator access and try again.</AdminAlert>
        </div>
      ) : null}

      <div className="grid gap-6 xl:grid-cols-[minmax(0,1.05fr)_minmax(0,0.95fr)]">
        <AdminSection title="Upload an image" description="JPEG, PNG, WebP or GIF. Maximum 5 MB. Files are stored in the private club-media bucket and served through short-lived signed links after access checks.">
          <MediaUploadForm />
        </AdminSection>
        <AdminSection title="Using media in content" description="A shared source for content images.">
          <ul className="space-y-3 text-[14px] leading-relaxed text-body">
            <li className="rounded-card border border-line bg-paper px-4 py-3">
              <span className="font-semibold text-navy">Copy URL</span> from an asset below, then paste/select it in a project, news or event image field.
            </li>
            <li className="rounded-card border border-line bg-paper px-4 py-3">
              <span className="font-semibold text-navy">Private bucket</span>: {MEDIA_EXPIRATION_NOTE} Do not upload confidential member documents here.
            </li>
            <li className="rounded-card border border-line bg-paper px-4 py-3">
              <span className="font-semibold text-navy">Deletion</span> is not exposed in this UI because existing content may reference uploaded files. Remove references before any manual storage cleanup.
            </li>
          </ul>
        </AdminSection>
      </div>

      <div className="mt-6">
        <AdminSection title={`Uploaded images (${withUrls.length})`} description="Search previews and copy secure portal media URLs for content forms.">
          {withUrls.length === 0 ? (
            <AdminEmptyState title="No images uploaded yet">
              Upload an image using the form above. Once uploaded, it can be reused across content records without re-uploading.
            </AdminEmptyState>
          ) : (
            <MediaLibraryGrid assets={withUrls} />
          )}
        </AdminSection>
      </div>
    </main>
  );
}
