import "server-only";

import { redirect } from "next/navigation";
import { getMembershipAccess } from "@/lib/membership";

export async function requireActiveAdmin() {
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
  if (
    access.kind !== "active" ||
    (access.profile.role !== "admin" && access.profile.role !== "super_admin")
  ) {
    redirect("/access-denied");
  }

  return access;
}

export function isAdminAccess(
  access: Awaited<ReturnType<typeof getMembershipAccess>>,
) {
  return (
    access.kind === "active" &&
    (access.profile.role === "admin" || access.profile.role === "super_admin")
  );
}
