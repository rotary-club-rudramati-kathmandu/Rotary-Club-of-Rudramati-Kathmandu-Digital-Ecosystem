import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { ProjectForm } from "@/components/admin/content-forms";
import { AdminAlert } from "@/components/admin/admin-alert";
import { AdminEmptyState } from "@/components/admin/admin-empty-state";
import { AdminPageHeader } from "@/components/admin/admin-page-header";
import { AdminSection } from "@/components/admin/admin-section";
import { AdminStatusBadge } from "@/components/admin/admin-status-badge";
import { requireActiveAdmin } from "@/lib/admin-access";
import { formatClubDate } from "@/lib/content";
import { resolveMediaSrc } from "@/lib/media";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import type { ProjectRecord } from "@rotary/shared";

export const metadata: Metadata = {
  title: "Projects administration",
  robots: { index: false, follow: false },
};

export const instant = false;

export default async function AdminProjectsPage() {
  return await Content();
}

async function Content() {
  await connection();
  await requireActiveAdmin();
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase
    .from("projects")
    .select("*")
    .order("created_at", { ascending: false });

  const projects = (data ?? []) as ProjectRecord[];
  const published = projects.filter((p) => p.status === "published").length;
  const drafts = projects.filter((p) => p.status === "draft").length;

  return (
    <main id="main" className="mx-auto w-full max-w-7xl px-4 py-8 lg:px-8 lg:py-10">
      <AdminPageHeader
        eyebrow="Club operations"
        title="Projects"
        description="Create, edit and publish service projects. Published public projects appear on the website and in the member app."
        action={<AdminStatusBadge tone="neutral">{projects.length} total</AdminStatusBadge>}
      />

      {error ? (
        <div className="mb-6">
          <AdminAlert>Projects could not be loaded. Check your administrator access and try again.</AdminAlert>
        </div>
      ) : null}

      <div className="grid gap-6 xl:grid-cols-[minmax(0,1.1fr)_minmax(0,0.9fr)]">
        <AdminSection title="New project" description="Add a service project. Drafts stay private until you publish them.">
          <ProjectForm />
        </AdminSection>

        <AdminSection title="Publishing notes" description="How project records behave.">
          <ul className="space-y-3 text-[14px] leading-relaxed text-body">
            <li className="rounded-card border border-line bg-paper px-4 py-3">
              <span className="font-semibold text-navy">Status</span> controls visibility: drafts and archived records are never public.
            </li>
            <li className="rounded-card border border-line bg-paper px-4 py-3">
              <span className="font-semibold text-navy">Members only</span> means published but visible only to active signed-in members.
            </li>
            <li className="rounded-card border border-line bg-paper px-4 py-3">
              <span className="font-semibold text-navy">Images</span> can be selected from the Media Library or uploaded there, then linked here by URL.
            </li>
          </ul>
          <p className="mt-4 text-[12px] leading-relaxed text-muted">
            Published: {published} · Drafts: {drafts} · Archived: {projects.length - published - drafts}
          </p>
        </AdminSection>
      </div>

      <div className="mt-6">
        <AdminSection
          title="All projects"
          description="Review, edit and open live public pages."
          action={<span className="text-[13px] font-medium text-muted">{projects.length} records</span>}
        >
          {projects.length === 0 ? (
            <AdminEmptyState title="No projects yet">
              Create the first project using the form above. Drafts are safe to save before publishing.
            </AdminEmptyState>
          ) : (
            <ul className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
              {projects.map((project) => {
                const imageUrl = resolveMediaSrc(project.image_url);
                return (
                  <li key={project.id} className="flex flex-col overflow-hidden rounded-card border border-line bg-white shadow-card">
                    <div className="relative aspect-[16/10] w-full overflow-hidden bg-surface">
                      {imageUrl ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={imageUrl}
                          alt={project.title}
                          loading="lazy"
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <div className="flex h-full w-full flex-col items-center justify-center gap-2 bg-surface px-4 text-center">
                          <span aria-hidden="true" className="h-1 w-10 rounded-full bg-gold" />
                          <span className="text-[12px] font-semibold text-royal">No image</span>
                          <span className="text-[11px] text-muted">Add an image URL in the project editor.</span>
                        </div>
                      )}
                    </div>
                    <div className="flex flex-1 flex-col p-5">
                      <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-royal">{project.category}</p>
                      <h3 className="mt-2 text-[17px] font-bold leading-snug text-navy">{project.title}</h3>
                      <div className="mt-2 flex flex-wrap items-center gap-2">
                        <AdminStatusBadge tone={project.status === "published" ? "positive" : project.status === "archived" ? "warning" : "neutral"}>
                          {project.status}
                        </AdminStatusBadge>
                        <AdminStatusBadge tone={project.visibility === "public" ? "positive" : "warning"}>
                          {project.visibility === "public" ? "Public" : "Members only"}
                        </AdminStatusBadge>
                        {project.featured ? <AdminStatusBadge tone="neutral">Featured</AdminStatusBadge> : null}
                      </div>
                      <p className="mt-3 line-clamp-3 text-[13px] leading-relaxed text-body">{project.summary}</p>
                      <p className="mt-3 text-[12px] text-muted">
                        {project.location ? `${project.location}` : null}
                        {project.location && project.project_date ? " · " : null}
                        {project.project_date ? formatClubDate(project.project_date) : null}
                        {(project.location || project.project_date) ? " · " : null}
                        /{project.slug}
                      </p>
                      <div className="mt-4 flex flex-wrap gap-2 border-t border-line pt-4">
                        <Link
                          href={`/admin/projects/${project.id}`}
                          className="inline-flex min-h-9 items-center rounded-[4px] border border-line-strong px-3 text-[12px] font-semibold text-navy hover:border-navy"
                        >
                          Edit
                        </Link>
                        {project.status === "published" && project.visibility === "public" ? (
                          <Link
                            href={`/projects/${project.slug}`}
                            className="inline-flex min-h-9 items-center rounded-[4px] border border-line-strong px-3 text-[12px] font-semibold text-royal hover:border-royal"
                          >
                            View live
                          </Link>
                        ) : null}
                      </div>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </AdminSection>
      </div>
    </main>
  );
}
