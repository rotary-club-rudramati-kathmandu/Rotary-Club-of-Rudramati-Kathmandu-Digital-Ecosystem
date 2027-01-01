import type { Metadata } from "next";
import Link from "next/link";
import { getClubAccess } from "@/lib/club-access";
import { ClubHeader } from "@/components/club/club-header";

export const metadata: Metadata = {
  title: "Club",
  robots: { index: false, follow: false },
};

export default async function ClubLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const access = await getClubAccess(slug);

  if (access.kind === "unauthenticated") {
    // Handled by individual pages; fallback here for layout-level guard.
    return null;
  }
  if (access.kind === "no-access") {
    return null;
  }

  const isAdmin = access.kind === "club-admin";

  return (
    <div className="flex min-h-full flex-col bg-white">
      <ClubHeader club={access.club} isAdmin={isAdmin} />

      <nav aria-label="Club navigation" className="border-b border-line bg-white">
        <div className="shell flex h-[48px] items-center gap-1 lg:h-[56px]">
          <Link
            href={`/clubs/${slug}`}
            className="flex min-w-0 items-center gap-2 rounded-[4px] px-3 text-[14px] font-semibold text-navy hover:bg-surface transition-colors"
          >
            Dashboard
          </Link>
          <Link
            href={`/clubs/${slug}/news`}
            className="flex min-w-0 items-center gap-2 rounded-[4px] px-3 text-[14px] font-semibold text-navy hover:bg-surface transition-colors"
          >
            News
          </Link>
          <Link
            href={`/clubs/${slug}/events`}
            className="flex min-w-0 items-center gap-2 rounded-[4px] px-3 text-[14px] font-semibold text-navy hover:bg-surface transition-colors"
          >
            Events
          </Link>
          <Link
            href={`/clubs/${slug}/projects`}
            className="flex min-w-0 items-center gap-2 rounded-[4px] px-3 text-[14px] font-semibold text-navy hover:bg-surface transition-colors"
          >
            Projects
          </Link>
          <Link
            href={`/clubs/${slug}/announcements`}
            className="flex min-w-0 items-center gap-2 rounded-[4px] px-3 text-[14px] font-semibold text-navy hover:bg-surface transition-colors"
          >
            Announcements
          </Link>
          <Link
            href={`/clubs/${slug}/members`}
            className="flex min-w-0 items-center gap-2 rounded-[4px] px-3 text-[14px] font-semibold text-navy hover:bg-surface transition-colors"
          >
            Directory
          </Link>
          {isAdmin && (
            <Link
              href={`/clubs/${slug}/admin`}
              className="flex min-w-0 items-center gap-2 rounded-[4px] px-3 text-[14px] font-semibold text-royal hover:bg-surface transition-colors"
            >
              Admin
            </Link>
          )}
        </div>
      </nav>

      <main className="flex-1">{children}</main>
    </div>
  );
}
