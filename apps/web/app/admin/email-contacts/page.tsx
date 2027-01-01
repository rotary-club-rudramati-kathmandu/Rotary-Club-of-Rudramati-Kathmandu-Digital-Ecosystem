import type { Metadata } from "next";
import { connection } from "next/server";
import { AdminEmptyState } from "@/components/admin/admin-empty-state";
import { AdminPageHeader } from "@/components/admin/admin-page-header";
import { AdminSection } from "@/components/admin/admin-section";
import {
  AddEmailContactForm,
  EmailContactRowActions,
} from "@/components/admin/email-contact-actions";
import { requireActiveAdmin } from "@/lib/admin-access";
import { formatClubDate } from "@/lib/content";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { emailContactListSchema } from "@rotary/shared";

export const metadata: Metadata = {
  title: "Email contacts",
  robots: { index: false, follow: false },
};

function formatDate(value: string) {
  return formatClubDate(value) || "Date unavailable";
}

export default async function AdminEmailContactsPage() {
  await connection();
  await requireActiveAdmin();

  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase
    .from("email_contacts")
    .select("id,email,created_at,created_by")
    .order("created_at", { ascending: false })
    .range(0, 199);

  if (error) {
    throw new Error("Unable to load email contacts.");
  }

  const parsed = emailContactListSchema.safeParse(data ?? []);
  if (!parsed.success) {
    throw new Error("Email contact data has an invalid shape.");
  }

  const contacts = parsed.data;

  return (
    <main id="main" className="mx-auto w-full max-w-7xl px-4 py-8 lg:px-8 lg:py-10">
      <AdminPageHeader
        eyebrow="Email system"
        title="Email contacts"
        description="Manage email addresses added for email-related workflows. Removing an address here removes only this contact record."
        action={<span className="inline-flex items-center rounded-full bg-surface px-3 py-1 text-[12px] font-semibold text-royal">{contacts.length} address{contacts.length === 1 ? "" : "es"}</span>}
      />

      <div className="grid gap-6 xl:grid-cols-[minmax(0,1.05fr)_minmax(0,0.95fr)]">
        <AdminSection
          title="Add email address"
          description="Add an address to the admin-managed email contact list."
        >
          <AddEmailContactForm />
          <p className="mt-4 text-[12px] leading-relaxed text-muted">
            Use this list for admin-managed email workflow contacts. It does not create a member account and does not change membership or invitation records.
          </p>
        </AdminSection>

        <AdminSection
          title="Removal behavior"
          description="What happens when an address is removed."
        >
          <ul className="space-y-3 text-[14px] leading-relaxed text-body">
            <li className="rounded-card border border-line bg-paper px-4 py-3">
              <span className="font-semibold text-navy">Removed:</span> the selected email contact record from this admin list.
            </li>
            <li className="rounded-card border border-line bg-paper px-4 py-3">
              <span className="font-semibold text-navy">Preserved:</span> member accounts, auth users, invitations, delivery logs, and historical email records.
            </li>
            <li className="rounded-card border border-line bg-paper px-4 py-3">
              <span className="font-semibold text-navy">Safety:</span> deletion requires confirmation and is authorized server-side for active administrators only.
            </li>
          </ul>
        </AdminSection>
      </div>

      <div className="mt-6">
        <AdminSection
          title="Saved email addresses"
          description="Addresses currently stored in the admin email contact list."
          action={<span className="text-[13px] font-medium text-muted">{contacts.length} total</span>}
        >
          {contacts.length === 0 ? (
            <AdminEmptyState title="No email addresses added">
              Add an address above. It will appear here and can be removed individually.
            </AdminEmptyState>
          ) : (
            <div className="overflow-x-auto">
              <table className="min-w-full border-collapse text-left">
                <thead>
                  <tr className="border-b border-line text-[11px] font-bold uppercase tracking-[0.08em] text-muted">
                    <th className="px-3 py-3 font-bold">Email address</th>
                    <th className="px-3 py-3 font-bold">Added</th>
                    <th className="px-3 py-3 font-bold">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {contacts.map((contact) => (
                    <tr key={contact.id} className="align-top">
                      <td className="px-3 py-4 text-[14px] font-medium text-navy break-all">{contact.email}</td>
                      <td className="px-3 py-4 text-[13px] text-body whitespace-nowrap">{formatDate(contact.created_at)}</td>
                      <td className="px-3 py-4">
                        <EmailContactRowActions contact={contact} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </AdminSection>
      </div>
    </main>
  );
}
