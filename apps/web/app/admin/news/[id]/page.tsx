import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { DeleteContentButton, NewsForm } from "@/components/admin/content-forms";
import { AdminPageHeader } from "@/components/admin/admin-page-header";
import { AdminSection } from "@/components/admin/admin-section";
import { requireActiveAdmin } from "@/lib/admin-access";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import type { NewsArticleRecord } from "@rotary/shared";

export const metadata: Metadata = {
  title: "Edit article",
  robots: { index: false, follow: false },
};

export const instant = false;

export default async function EditNewsPage({ params }: { params: Promise<{ id: string }> }) {
  return await Content({ params });
}

async function Content({ params }: { params: Promise<{ id: string }> }) {
  await connection();
  await requireActiveAdmin();
  const { id } = await params;
  const supabase = await createSupabaseServerClient();
  const { data } = await supabase.from("news_articles").select("*").eq("id", id).maybeSingle();
  if (!data) notFound();
  const article = data as NewsArticleRecord;

  return (
    <main id="main" className="mx-auto w-full max-w-7xl px-4 py-8 lg:px-8 lg:py-10">
      <Link href="/admin/news" className="text-[13px] font-semibold text-royal hover:underline">
        ← All articles
      </Link>
      <div className="mt-4">
        <AdminPageHeader eyebrow="Club operations" title="Edit article" description="Update the article. Original author and first-publish metadata are preserved by the server." />
      </div>
      <AdminSection title={article.title} description={`Slug: /${article.slug}`}>
        <NewsForm article={article} />
      </AdminSection>
      <div className="mt-6 rounded-card border border-error/20 bg-error-bg p-5">
        <p className="text-[14px] font-semibold text-navy">Danger zone</p>
        <p className="mt-1 text-[13px] leading-relaxed text-body">Deleting removes this article from the website and mobile app immediately. This cannot be undone from the UI.</p>
        <div className="mt-4">
          <DeleteContentButton id={article.id} kind="news_articles" />
        </div>
      </div>
    </main>
  );
}
