import type { Metadata } from "next";
import Link from "next/link";
import { getClubAccess } from "@/lib/club-access";
import { ClubHeader } from "@/components/club/club-header";

type NavItem = {
  label: string;
  href: string;
};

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
    return null;
  }
  if (access.kind === "no-access") {
    return null;
  }

  const isAdmin = access.kind === "club-admin";

  const navItems: NavItem[] = [
    { label: "Dashboard", href: `/clubs/${slug}` },
    { label: "News", href: `/clubs/${slug}/news` },
    { label: "Events", href: `/clubs/${slug}/events` },
    { label: "Projects", href: `/clubs/${slug}/projects` },
    { label: "Announcements", href: `/clubs/${slug}/announcements` },
    { label: "Directory", href: `/clubs/${slug}/members` },
  ];

  if (isAdmin) {
    navItems.push({ label: "Admin", href: `/clubs/${slug}/admin` });
  }

  return (
    <div className="flex min-h-full flex-col bg-white">
      <ClubHeader club={access.club} isAdmin={isAdmin} />

      <nav aria-label="Club navigation" className="border-b border-line bg-white">
        <div className="shell flex h-[48px] items-center gap-1 lg:h-[56px]">
          {navItems.map((item) => (
            <Link
              key={item.label}
              href={item.href}
              className="flex min-w-0 items-center gap-2 rounded-[4px] px-3 text-[14px] font-semibold text-navy hover:bg-surface transition-colors"
            >
              {item.label}
            </Link>
          ))}
        </div>
      </nav>

      <main className="flex-1">{children}</main>
    </div>
  );
}
