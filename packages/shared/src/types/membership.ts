export const membershipRoles = ["member", "admin", "super_admin"] as const;

export type MembershipRole = (typeof membershipRoles)[number];

export const membershipStatuses = [
  "pending",
  "active",
  "rejected",
  "revoked",
] as const;

export type MembershipStatus = (typeof membershipStatuses)[number];

export const invitationStatuses = [
  "pending",
  "accepted",
  "expired",
  "revoked",
] as const;

export type InvitationStatus = (typeof invitationStatuses)[number];

export type MemberProfile = {
  id: string;
  email: string;
  display_name: string;
  role: MembershipRole;
  status: MembershipStatus;
  created_at: string;
  updated_at: string;
  approved_at: string | null;
};

export type MembershipInvitation = {
  id: string;
  email: string;
  status: InvitationStatus;
  delivery_status: "pending" | "sent" | "failed";
  expires_at: string;
  created_at: string;
  delivered_at: string | null;
};

export type EmailContact = {
  id: string;
  email: string;
  created_at: string;
  created_by: string | null;
};
