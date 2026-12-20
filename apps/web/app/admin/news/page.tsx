import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { NewsForm } from "@/components/admin/content-forms";
import { AdminAlert } from "@/components/admin/admin-alert";
import { AdminEmptyState } from "@/components/admin/admin-empty-state";
import { AdminPageHeader } from "@/components/admin/admin-page-header";
import { AdminSection } from "@/components/admin/admin-section";
import { AdminStatusBadge } from "@/components/admin/admin-status-badge";
import { requireActiveAdmin } from "@/lib/admin-access";
import { formatClubDate } from "@/lib/content";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import type { NewsArticleRecord } from "@rotary/shared";

export const metadata: Metadata = {
  title: "News administration",
  robots: { index: false, follow: false },
};

export const instant = false;

export default async function AdminNewsPage() {
  return await Content();
}

async function Content() {
  await connection();
  await requireActiveAdmin();
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase
    .from("news_articles")
    .select("*")
    .order("created_at", { ascending: false });
  const articles = (data ?? []) as NewsArticleRecord[];
  const published = articles.filter((a) => a.status === "published").length;
  const drafts = articles.filter((a) => a.status === "draft").length;

  return (
    <main id="main" className="mx-auto w-full max-w-7xl px-4 py-8 lg:px-8 lg:py-10">
      <AdminPageHeader
        eyebrow="Club operations"
        title="News & articles"
        description="Publish updates for the website and the member application. Drafts stay private until published."
        action={<AdminStatusBadge tone="neutral">{articles.length} total</AdminStatusBadge>}
      />

      {error ? (
        <div className="mb-6">
          <AdminAlert>Articles could not be loaded. Check your administrator access and try again.</AdminAlert>
        </div>
      ) : null}

      <div className="grid gap-6 xl:grid-cols-[minmax(0,1.1fr)_minmax(0,0.9fr)]">
        <AdminSection title="New article" description="Write and save a news update. Use the Media Library for cover images.">
          <NewsForm />
        </AdminSection>
        <AdminSection title="Publishing notes" description="How article records behave.">
          <ul className="space-y-3 text-[14px] leading-relaxed text-body">
            <li className="rounded-card border border-line bg-paper px-4 py-3">
              <span className="font-semibold text-navy">Author and publish history</span> are preserved by the server when editing existing articles.
            </li>
            <li className="rounded-card border border-line bg-paper px-4 py-3">
              <span className="font-semibold text-navy">Public articles</span> appear on the website and can also be read by the mobile app.
            </li>
            <li className="rounded-card border border-line bg-paper px-4 py-3">
              <span className="font-semibold text-navy">Members only</span> keeps a published article restricted to active signed-in members.
            </li>
          </ul>
          <p className="mt-4 text-[12px] leading-relaxed text-muted">
            Published: {published} · Drafts: {drafts} · Archived: {articles.length - published - drafts}
          </p>
        </AdminSection>
      </div>

      <div className="mt-6">
        <AdminSection title="All articles" description="Review, edit and open live public articles." action={<span className="text-[13px] font-medium text-muted">{articles.length} records</span>}>
          {articles.length === 0 ? (
            <AdminEmptyState title="No articles yet">
              Create the first article using the form above. Drafts are safe to save before publishing.
            </AdminEmptyState>
          ) : (
            <ul className="grid gap-3">
              {articles.map((article) => (
                <li key={article.id} className="rounded-card border border-line bg-paper p-5">
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="text-[15px] font-bold text-navy">{article.title}</p>
                        <AdminStatusBadge tone={article.status === "published" ? "positive" : article.status === "archived" ? "warning" : "neutral"}>
                          {article.status}
                        </AdminStatusBadge>
                        <AdminStatusBadge tone={article.visibility === "public" ? "positive" : "warning"}>
                          {article.visibility === "public" ? "Public" : "Members only"}
                        </AdminStatusBadge>
                      </div>
                      <p className="mt-2 text-[13px] text-body">{article.summary}</p>
                      <p className="mt-2 text-[12px] text-muted">
                        {article.category} · /{article.slug}
                        {article.published_at ? ` · Published ${formatClubDate(article.published_at)}` : " · Not published"}
                      </p>
                    </div>
                    <div className="flex flex-wrap gap-2 sm:shrink-0">
                      <Link href={`/admin/news/${article.id}`} className="inline-flex min-h-9 items-center rounded-[4px] border border-line-strong px-3 text-[12px] font-semibold text-navy hover:border-navy">Edit</Link>
                      {article.status === "published" && article.visibility === "public" ? (
                        <Link href={`/news/${article.slug}`} className="inline-flex min-h-9 items-center rounded-[4px] border border-line-strong px-3 text-[12px] font-semibold text-royal hover:border-royal">View live</Link>
                      ) : null}
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </AdminSection>
      </div>
    </main>
  );
}
