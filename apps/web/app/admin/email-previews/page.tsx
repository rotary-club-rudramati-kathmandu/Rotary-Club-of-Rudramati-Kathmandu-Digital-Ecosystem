import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { AdminPageHeader } from "@/components/admin/admin-page-header";
import { AdminSection } from "@/components/admin/admin-section";
import { AdminStatusBadge } from "@/components/admin/admin-status-badge";
import { getMembershipAccess } from "@/lib/membership";
import { templateCatalog } from "@/lib/email/templates";

export const metadata: Metadata = {
  title: "Email template previews",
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
  // Local/dev preview mode is intentionally open for visual QA. No real
  // emails are sent and no provider is called from preview routes.
}

export default async function EmailPreviewsPage() {
  await connection();
  return await EmailPreviewsContent();
}

async function EmailPreviewsContent() {
  await connection();
  await assertPreviewAccess();

  const groups = ["Authentication", "Membership", "Administration", "Public communication"] as const;
  return (
    <main id="main" className="mx-auto w-full max-w-7xl px-4 py-8 lg:px-8 lg:py-10">
      <AdminPageHeader
        eyebrow="Email system"
        title="Transactional email previews"
        description="Internal preview of branded email templates using test data only. No emails are sent from this page."
      />
      <div className="mb-6 rounded-card border border-line bg-white p-4 text-[13px] leading-relaxed text-body">
        <p><span className="font-semibold text-navy">Preview only:</span> templates render with test data. No emails are sent and no delivery is triggered.</p>
        <p className="mt-2"><span className="font-semibold text-navy">Production note:</span> this route is disabled in production unless <code>EMAIL_PREVIEWS_ENABLED=true</code> and an active administrator is signed in.</p>
      </div>

      <div className="space-y-6">
        {groups.map((group) => {
          const items = templateCatalog.filter((t) => t.category === group);
          if (items.length === 0) return null;
          return (
            <AdminSection key={group} title={group} description="Preview templates in this category." action={<span className="text-[13px] font-medium text-muted">{items.length} templates</span>}>
              <ul className="grid gap-4 md:grid-cols-2">
                {items.map((template) => (
                  <li key={template.id} className="rounded-card border border-line bg-paper p-5">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <h3 className="text-[15px] font-bold text-navy">{template.name}</h3>
                        <p className="mt-1 text-[13px] leading-relaxed text-body">{template.trigger}</p>
                      </div>
                      <AdminStatusBadge tone={template.workflowStatus === "implemented" ? "positive" : "neutral"}>
                        {template.workflowStatus === "implemented" ? "Wired" : "Ready"}
                      </AdminStatusBadge>
                    </div>
                    <p className="mt-3 text-[12px] text-muted"><span className="font-semibold text-navy">Subject:</span> {template.subject}</p>
                    <p className="mt-1 text-[12px] text-muted"><span className="font-semibold text-navy">Recipient:</span> {template.recipient}</p>
                    <div className="mt-4">
                      <Link href={`/admin/email-previews/${template.id}`} className="inline-flex min-h-10 items-center rounded-[4px] bg-royal px-4 text-[13px] font-semibold text-white hover:bg-royal-dark focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-royal/30">Preview template</Link>
                    </div>
                  </li>
                ))}
              </ul>
            </AdminSection>
          );
        })}
      </div>
    </main>
  );
}
