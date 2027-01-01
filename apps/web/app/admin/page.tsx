import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { AdminAlert } from "@/components/admin/admin-alert";
import { AdminEmptyState } from "@/components/admin/admin-empty-state";
import { AdminSection } from "@/components/admin/admin-section";
import { AdminStatCard } from "@/components/admin/admin-stat-card";
import { AdminStatusBadge } from "@/components/admin/admin-status-badge";
import { ClubCalendar } from "@/components/admin/club-calendar";
import { ButtonLink } from "@/components/ui/button-link";
import { getSuperAdminDashboardData } from "@/lib/admin-dashboard";
import { currentKathmanduAdDate } from "@/lib/club-calendar";
import { getMembershipAccess } from "@/lib/membership";

export const metadata: Metadata = {
  title: "Administration overview",
  robots: { index: false, follow: false },
};

// The page reads the session and uses the client admin chrome, so it does not
// participate in instant-navigation/static-shell validation.
export const instant = false;

const quickActionClass =
  "group flex items-start justify-between gap-3 rounded-card border border-line bg-paper px-4 py-4 text-left transition-colors hover:border-line-strong hover:bg-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-royal/30";

export default async function AdminPage() {
  return await SuperAdminOverview();
}

async function SuperAdminOverview() {
  await connection();

  const access = await getMembershipAccess();
  if (access.kind === "unauthenticated") {
    redirect("/login");
  }
  if (access.kind === "pending") {
    redirect("/pending-approval");
  }
  if (access.kind === "rejected" || access.kind === "revoked") {
    redirect("/membership-unavailable");
  }
  if (access.kind !== "active") {
    redirect("/access-denied");
  }
  if (access.profile.role === "admin") {
    redirect("/admin/members");
  }
  if (access.profile.role !== "super_admin") {
    redirect("/access-denied");
  }

  let data;
  try {
    data = await getSuperAdminDashboardData();
  } catch {
    return (
      <main id="main" className="mx-auto w-full max-w-7xl px-4 py-10 lg:px-8">
        <div role="alert">
          <AdminEmptyState
            title="Overview unavailable"
            action={
              <ButtonLink href="/member" variant="outline-navy">
                Return to member area
              </ButtonLink>
            }
          >
            The dashboard could not load its data. No figures are shown rather
            than displaying misleading numbers. Try again after reloading the
            page.
          </AdminEmptyState>
        </div>
      </main>
    );
  }

  const pendingAttention = data.membership.pending + data.invitations.pending;
  const todayAd = currentKathmanduAdDate();

  return (
    <main id="main" className="mx-auto w-full max-w-7xl px-4 py-8 lg:px-8 lg:py-10">
      <div className="mb-8 flex flex-col gap-5 xl:flex-row xl:items-end xl:justify-between">
        <div className="max-w-3xl">
          <p className="eyebrow">Super Admin overview</p>
          <h1 className="section-title mt-4 text-[1.85rem] sm:text-[2.2rem]">
            Club overview
          </h1>
          <p className="section-lede mt-4">
            A factual view of membership, invitations, and published club content.
            Figures below come from the existing secure administration data layer.
          </p>
        </div>
        <div className="flex flex-wrap gap-3">
          <ButtonLink href="/admin/members" variant="navy">
            Review members
          </ButtonLink>
          <ButtonLink href="/admin/projects" variant="outline-navy">
            Manage projects
          </ButtonLink>
        </div>
      </div>

      <section aria-labelledby="club-indicators" className="space-y-4">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="eyebrow">Club indicators</p>
            <h2 id="club-indicators" className="mt-2 text-[20px] font-bold tracking-[-0.01em] text-navy sm:text-[24px]">
              Membership and publishing status
            </h2>
          </div>
          <p className="text-[13px] text-muted">Live figures from existing administration records.</p>
        </div>
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <AdminStatCard
            label="Total members"
            value={data.membershipTotal}
            hint="All membership records on file"
          />
          <AdminStatCard
            label="Active members"
            value={data.membership.active}
            hint="Approved, active members"
            tone="positive"
          />
          <AdminStatCard
            label="Pending memberships"
            value={data.membership.pending}
            hint="Waiting for an administrator decision"
            tone={data.membership.pending > 0 ? "warning" : "default"}
          />
          <AdminStatCard
            label="Pending invitations"
            value={data.invitations.pending}
            hint="Outstanding membership invitations"
            tone={data.invitations.pending > 0 ? "warning" : "default"}
          />
        </div>

        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <AdminStatCard label="Published projects" value={data.published.projects} hint="Public website and mobile app" />
          <AdminStatCard label="Published news" value={data.published.news} hint="Public articles" />
          <AdminStatCard label="Upcoming events" value={data.published.upcomingEvents} hint="Published future events" />
          <AdminStatCard
            label="Public announcements"
            value={data.published.announcements}
            hint="Visible to the public"
          />
        </div>
      </section>

      <div className="mt-8">
        <AdminSection
          title="Club calendar"
          description="Bikram Sambat calendar with club events from existing event records. Select a date to view its events."
        >
          {data.calendar.unavailable ? (
            <AdminAlert>
              Club events could not be loaded for the calendar. Existing event
              records are unchanged. Try again after reloading the page.
            </AdminAlert>
          ) : (
            <ClubCalendar
              events={data.calendar.events}
              todayAd={todayAd}
            />
          )}
        </AdminSection>
      </div>

      <div className="mt-8 grid gap-6 xl:grid-cols-[minmax(0,1.45fr)_minmax(0,1fr)]">
        <AdminSection
          title="Membership operations"
          description="Review the register, handle approvals, and monitor invitation status."
          action={
            <AdminStatusBadge tone={pendingAttention > 0 ? "warning" : "positive"}>
              {pendingAttention > 0 ? `${pendingAttention} needing attention` : "No pending items"}
            </AdminStatusBadge>
          }
        >
          <div className="grid gap-4 lg:grid-cols-2">
            <div className="rounded-card border border-line bg-paper p-4">
              <p className="text-[12px] font-semibold uppercase tracking-[0.08em] text-muted">
                Membership breakdown
              </p>
              <ul className="mt-3 divide-y divide-line">
                <StatusRow label="Active" value={data.membership.active} tone="positive" />
                <StatusRow label="Pending review" value={data.membership.pending} tone="warning" />
                <StatusRow label="Declined" value={data.membership.rejected} />
                <StatusRow label="Revoked" value={data.membership.revoked} tone="danger" />
              </ul>
            </div>
            <div className="rounded-card border border-line bg-paper p-4">
              <p className="text-[12px] font-semibold uppercase tracking-[0.08em] text-muted">
                Invitation status
              </p>
              <div className="mt-4 space-y-4">
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <p className="text-[14px] font-semibold text-navy">Outstanding invitations</p>
                    <p className="mt-1 text-[12px] leading-relaxed text-muted">
                      Invitations created but not yet accepted.
                    </p>
                  </div>
                  <p className="text-[24px] font-bold leading-none text-navy">{data.invitations.pending}</p>
                </div>
                <div className="border-t border-line pt-4">
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <p className="text-[14px] font-semibold text-navy">Delivery failures</p>
                      <p className="mt-1 text-[12px] leading-relaxed text-muted">
                        Invitations marked as failed by the existing delivery workflow.
                      </p>
                    </div>
                    <AdminStatusBadge tone={data.invitations.deliveryFailed > 0 ? "danger" : "positive"}>
                      {data.invitations.deliveryFailed} failed
                    </AdminStatusBadge>
                  </div>
                </div>
              </div>
            </div>
          </div>
          <div className="mt-5 flex flex-wrap items-center gap-3">
            <ButtonLink href="/admin/members" variant="navy">
              Open membership administration
            </ButtonLink>
            <Link href="/admin/email-previews" className="inline-flex min-h-11 items-center rounded-[4px] border border-transparent px-1 text-[14px] font-semibold text-royal underline-offset-4 hover:underline">
              Review email previews
            </Link>
          </div>
        </AdminSection>

        <AdminSection
          title="Quick actions"
          description="Common Super Admin tasks across membership and content."
        >
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-1">
            <QuickAction href="/admin/members" label="Manage members" description="Review registrations, approvals and invitations." />
            <QuickAction href="/admin/email-contacts" label="Manage email contacts" description="Add or remove admin-managed email addresses." />
            <QuickAction href="/admin/projects" label="Manage projects" description="Create, edit and publish service projects." />
            <QuickAction href="/admin/news" label="Manage news" description="Publish updates for website and app." />
            <QuickAction href="/admin/events" label="Manage events" description="Maintain meetings and club activities." />
            <QuickAction href="/admin/announcements" label="Manage announcements" description="Share notices with members and the public." />
            <QuickAction href="/admin/media" label="Open media library" description="Upload and reuse images in content." />
          </div>
          <p className="mt-4 text-[12px] leading-relaxed text-muted">
            Role and permission changes are handled in member administration. Platform settings remain environment-managed.
          </p>
        </AdminSection>
      </div>

      <div className="mt-6 grid gap-6 xl:grid-cols-2">
        <AdminSection
          title="Recent administration activity"
          description="Latest events recorded by the existing membership audit trail."
        >
          {data.audit.length === 0 ? (
            <AdminEmptyState title="No activity recorded">
              Administrative actions will appear here once invitations,
              approvals, or role changes are recorded.
            </AdminEmptyState>
          ) : (
            <ol className="divide-y divide-line">
              {data.audit.map((event) => (
                <li
                  key={event.id}
                  className="flex flex-col gap-1 py-3 first:pt-0 last:pb-0 sm:flex-row sm:items-start sm:justify-between"
                >
                  <div className="min-w-0">
                    <p className="text-[14px] font-semibold text-navy">{event.label}</p>
                    <p className="mt-0.5 text-[12px] text-muted">Recorded in membership audit log</p>
                  </div>
                  <time dateTime={event.iso} className="shrink-0 text-[12px] text-muted sm:pt-0.5">
                    {event.timestamp}
                  </time>
                </li>
              ))}
            </ol>
          )}
        </AdminSection>

        <AdminSection
          title="Published club register"
          description="Published content currently used by the public website and mobile app."
          action={
            <Link href="/admin/projects" className="inline-flex min-h-10 items-center text-[13px] font-semibold text-royal underline-offset-4 hover:underline">
              Open content
            </Link>
          }
        >
          <div className="grid gap-3 sm:grid-cols-2">
            <PublishedCount label="Projects" value={data.published.projects} href="/admin/projects" />
            <PublishedCount label="Upcoming events" value={data.published.upcomingEvents} href="/admin/events" />
            <PublishedCount label="News articles" value={data.published.news} href="/admin/news" />
            <PublishedCount label="Public announcements" value={data.published.announcements} href="/admin/announcements" />
          </div>
          <p className="mt-4 text-[12px] leading-relaxed text-muted">
            {data.published.note}
          </p>
        </AdminSection>
      </div>
    </main>
  );
}

function StatusRow({
  label,
  value,
  tone = "neutral",
}: {
  label: string;
  value: number;
  tone?: "neutral" | "positive" | "warning" | "danger";
}) {
  return (
    <li className="flex items-center justify-between gap-4 py-3 first:pt-0 last:pb-0">
      <span className="text-[14px] font-medium text-body">{label}</span>
      <AdminStatusBadge tone={tone}>{value}</AdminStatusBadge>
    </li>
  );
}

function QuickAction({
  href,
  label,
  description,
}: {
  href: string;
  label: string;
  description: string;
}) {
  return (
    <Link href={href} className={quickActionClass}>
      <span className="min-w-0">
        <span className="block text-[14px] font-semibold text-navy">{label}</span>
        <span className="mt-1 block text-[12px] leading-relaxed text-muted">{description}</span>
      </span>
      <span aria-hidden="true" className="mt-0.5 text-[16px] font-semibold text-royal transition-transform group-hover:translate-x-0.5">
        →
      </span>
    </Link>
  );
}

function PublishedCount({
  label,
  value,
  href,
}: {
  label: string;
  value: number;
  href: string;
}) {
  return (
    <Link
      href={href}
      className="rounded-card border border-line bg-paper p-4 transition-colors hover:border-line-strong hover:bg-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-royal/30"
    >
      <p className="text-[12px] font-semibold uppercase tracking-[0.08em] text-muted">
        {label}
      </p>
      <p className="mt-2 text-[24px] font-bold leading-none text-navy">{value}</p>
      <p className="mt-2 text-[12px] font-medium text-royal">Manage</p>
    </Link>
  );
}
