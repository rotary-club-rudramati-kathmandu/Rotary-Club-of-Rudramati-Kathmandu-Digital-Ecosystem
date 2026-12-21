import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { DeleteContentButton, ProjectForm } from "@/components/admin/content-forms";
import { AdminPageHeader } from "@/components/admin/admin-page-header";
import { AdminSection } from "@/components/admin/admin-section";
import { requireActiveAdmin } from "@/lib/admin-access";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import type { ProjectRecord } from "@rotary/shared";

export const metadata: Metadata = {
  title: "Edit project",
  robots: { index: false, follow: false },
};

export const instant = false;

export default async function EditProjectPage({ params }: { params: Promise<{ id: string }> }) {
  return await Content({ params });
}

async function Content({ params }: { params: Promise<{ id: string }> }) {
  await connection();
  await requireActiveAdmin();
  const { id } = await params;
  const supabase = await createSupabaseServerClient();
  const { data } = await supabase.from("projects").select("*").eq("id", id).maybeSingle();
  if (!data) notFound();
  const project = data as ProjectRecord;

  return (
    <main id="main" className="mx-auto w-full max-w-7xl px-4 py-8 lg:px-8 lg:py-10">
      <Link href="/admin/projects" className="text-[13px] font-semibold text-royal hover:underline">
        ← All projects
      </Link>
      <div className="mt-4">
        <AdminPageHeader eyebrow="Club operations" title="Edit project" description="Update the project record. Publishing and visibility follow the selected status." />
      </div>
      <AdminSection title={project.title} description={`Slug: /${project.slug}`}>
        <ProjectForm project={project} />
      </AdminSection>
      <div className="mt-6 rounded-card border border-error/20 bg-error-bg p-5">
        <p className="text-[14px] font-semibold text-navy">Danger zone</p>
        <p className="mt-1 text-[13px] leading-relaxed text-body">Deleting removes this project from the website and mobile app immediately. This cannot be undone from the UI.</p>
        <div className="mt-4">
          <DeleteContentButton id={project.id} kind="projects" />
        </div>
      </div>
    </main>
  );
}
