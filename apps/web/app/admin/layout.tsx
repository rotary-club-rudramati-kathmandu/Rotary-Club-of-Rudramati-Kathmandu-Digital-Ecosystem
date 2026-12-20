import { connection } from "next/server";
import type { ReactNode } from "react";
import { LogoutForm } from "@/components/auth/logout-form";
import { AdminHeader, type AdminHeaderUser } from "@/components/admin/admin-header";
import { AdminSidebar } from "@/components/admin/admin-sidebar";
import { getMembershipAccess } from "@/lib/membership";
import type { AdminRole } from "@/content/admin-navigation";

// The admin chrome reads the session and uses client navigation hooks, so it
// does not participate in instant-navigation/static-shell validation.
export const instant = false;

const roleLabels = {
  super_admin: "Super Admin",
  admin: "Club Admin",
  member: "Member",
} as const;

export default async function AdminLayout({ children }: { children: ReactNode }) {
  await connection();

  // The chrome is informational only; access is enforced by each page and by
  // server actions. A failed/unauthenticated lookup must not break the existing
  // email-preview routes, which are intentionally open in development.
  let role: AdminRole = null;
  let user: AdminHeaderUser | null = null;
  try {
    const access = await getMembershipAccess();
    if (access.kind === "active") {
      role = access.profile.role;
      user = {
        displayName: access.profile.display_name || access.profile.email,
        email: access.profile.email,
        roleLabel: roleLabels[access.profile.role],
      };
    }
  } catch {
    role = null;
    user = null;
  }

  return (
    <div data-admin-portal className="flex min-h-screen flex-col bg-surface lg:flex-row">
      <style>{`
        body:has([data-admin-portal]) > header,
        body:has([data-admin-portal]) > footer {
          display: none;
        }
      `}</style>
      <AdminSidebar role={role} />
      <div className="flex min-w-0 flex-1 flex-col">
        <AdminHeader
          user={user}
          homeHref={role === "admin" ? "/admin/members" : "/admin"}
        >
          <LogoutForm />
        </AdminHeader>
        {children}
      </div>
    </div>
  );
}
