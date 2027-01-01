/**
 * Administration portal navigation model.
 *
 * This is a UI classification only. Authorization is enforced server-side by
 * `getMembershipAccess()` and the existing database RPCs/RLS policies.
 *
 * Items with `available: false` describe planned modules. They are rendered as
 * disabled entries rather than links so the dashboard never exposes a broken
 * destination or implies a feature that does not exist yet.
 */

export type AdminRole = "super_admin" | "admin" | "member" | null;

export type AdminPermission = "platform" | "membership" | "content" | "view";

export type AdminNavigationItem = {
  label: string;
  href?: string;
  /** Lowest role that should see this destination in the UI. */
  minRole: "super_admin" | "admin" | "member";
  permission: AdminPermission;
  available: boolean;
  /** Short note shown for planned modules. */
  note?: string;
};

export type AdminNavigationGroup = {
  label: string;
  items: AdminNavigationItem[];
};

const roleRank: Record<NonNullable<AdminRole>, number> = {
  member: 0,
  admin: 1,
  super_admin: 2,
};

export function canSeeAdminItem(role: AdminRole, item: AdminNavigationItem) {
  if (role === null) {
    return false;
  }
  return roleRank[role] >= roleRank[item.minRole];
}

export const adminNavigation: AdminNavigationGroup[] = [
  {
    label: "Workspace",
    items: [
      {
        label: "Overview",
        href: "/admin",
        minRole: "super_admin",
        permission: "platform",
        available: true,
      },
      {
        label: "Members",
        href: "/admin/members",
        minRole: "admin",
        permission: "membership",
        available: true,
      },
      {
        label: "Email contacts",
        href: "/admin/email-contacts",
        minRole: "admin",
        permission: "content",
        available: true,
      },
      {
        label: "Email previews",
        href: "/admin/email-previews",
        minRole: "admin",
        permission: "content",
        available: true,
      },
    ],
  },
  {
    label: "Club operations",
    items: [
      {
        label: "Projects",
        href: "/admin/projects",
        minRole: "admin",
        permission: "content",
        available: true,
      },
      {
        label: "Events & Meetings",
        href: "/admin/events",
        minRole: "admin",
        permission: "content",
        available: true,
      },
      {
        label: "News & Articles",
        href: "/admin/news",
        minRole: "admin",
        permission: "content",
        available: true,
      },
      {
        label: "Announcements",
        href: "/admin/announcements",
        minRole: "admin",
        permission: "content",
        available: true,
      },
      {
        label: "Media Library",
        href: "/admin/media",
        minRole: "admin",
        permission: "content",
        available: true,
      },
    ],
  },
  {
    label: "Administration",
    items: [
      {
        label: "Roles & Permissions",
        minRole: "super_admin",
        permission: "platform",
        available: false,
        note: "Existing role controls are available on the Members page.",
      },
      {
        label: "Settings",
        minRole: "super_admin",
        permission: "platform",
        available: false,
        note: "Platform settings are managed through environment configuration.",
      },
    ],
  },
];

export function adminPageTitle(pathname: string) {
  for (const group of adminNavigation) {
    for (const item of group.items) {
      if (!item.href) {
        continue;
      }
      if (item.href === "/admin" && pathname === "/admin") {
        return item.label;
      }
      if (
        item.href !== "/admin" &&
        (pathname === item.href || pathname.startsWith(`${item.href}/`))
      ) {
        return item.label;
      }
    }
  }
  return "Administration";
}
