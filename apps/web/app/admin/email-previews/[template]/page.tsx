import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { connection } from "next/server";
import { AdminPageHeader } from "@/components/admin/admin-page-header";
import { AdminSection } from "@/components/admin/admin-section";
import { getMembershipAccess } from "@/lib/membership";
import { getTemplatePreview, templateCatalog, type EmailTemplateId } from "@/lib/email/templates";

export const metadata: Metadata = {
  title: "Email preview",
  robots: { index: false, follow: false },
};

export const instant = false;

async function assertPreviewAccess() {
  if (process.env.NODE_ENV === "production") {
    if (process.env.EMAIL_PREVIEWS_ENABLED !== "true") {
      redirect("/access-denied");
    }
    const access = await getMembershipAccess();
    if (
      access.kind !== "active" ||
      (access.profile.role !== "admin" && access.profile.role !== "super_admin")
    ) {
      redirect("/access-denied");
    }
    return;
  }
}

export default async function EmailPreviewPage({ params }: { params: Promise<{ template: string }> }) {
  await connection();
  return await EmailPreviewContent({ params });
}

async function EmailPreviewContent({ params }: { params: Promise<{ template: string }> }) {
  await connection();
  await assertPreviewAccess();

  const { template } = await params;
  const meta = templateCatalog.find((t) => t.id === template);
  if (!meta) notFound();

  const rendered = getTemplatePreview(meta.id as EmailTemplateId);

  return (
    <main id="main" className="mx-auto w-full max-w-7xl px-4 py-8 lg:px-8 lg:py-10">
      <Link href="/admin/email-previews" className="text-[13px] font-semibold text-royal hover:underline">← All email previews</Link>
      <div className="mt-4">
        <AdminPageHeader eyebrow="Email preview" title={meta.name} description="Rendered with test data only. No email is sent from this page." />
      </div>

      <AdminSection title="Template details" description="Metadata and variables used by this template.">
        <dl className="grid gap-3 text-[13px] text-body sm:grid-cols-2">
          <div><dt className="font-semibold text-navy">Category</dt><dd className="mt-1">{meta.category}</dd></div>
          <div><dt className="font-semibold text-navy">Status</dt><dd className="mt-1">{meta.workflowStatus}</dd></div>
          <div><dt className="font-semibold text-navy">Recipient</dt><dd className="mt-1">{meta.recipient}</dd></div>
          <div><dt className="font-semibold text-navy">Trigger</dt><dd className="mt-1">{meta.trigger}</dd></div>
          <div className="sm:col-span-2"><dt className="font-semibold text-navy">Subject</dt><dd className="mt-1">{rendered.subject}</dd></div>
          <div className="sm:col-span-2"><dt className="font-semibold text-navy">Preheader</dt><dd className="mt-1">{rendered.preheader}</dd></div>
          <div className="sm:col-span-2"><dt className="font-semibold text-navy">Variables</dt><dd className="mt-1 break-words">{meta.variables.join(", ")}</dd></div>
        </dl>
      </AdminSection>

      <div className="mt-6 grid gap-6 xl:grid-cols-[minmax(0,1fr)_390px]">
        <AdminSection title="Desktop preview" description="Rendered in a sandboxed iframe.">
          <div className="overflow-hidden rounded-card border border-line bg-[#e9ecef] p-4">
            <iframe title="Desktop email preview" sandbox="" className="h-[860px] w-full rounded-[6px] border border-line bg-white" srcDoc={rendered.html} />
          </div>
        </AdminSection>
        <AdminSection title="Mobile preview" description="375px sandboxed preview.">
          <div className="flex justify-center overflow-hidden rounded-card border border-line bg-[#e9ecef] p-4">
            <iframe title="Mobile email preview" sandbox="" className="h-[760px] w-[375px] max-w-full rounded-[24px] border border-line-strong bg-white" srcDoc={rendered.html} />
          </div>
        </AdminSection>
      </div>

      <div className="mt-6">
        <AdminSection title="Plain-text version" description="Text fallback used by the template.">
          <pre className="overflow-auto rounded-card border border-line bg-paper p-5 text-[12px] leading-relaxed text-body whitespace-pre-wrap">{rendered.text}</pre>
        </AdminSection>
      </div>
    </main>
  );
}
