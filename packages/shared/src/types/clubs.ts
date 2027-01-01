export const clubStatuses = ["active", "inactive"] as const;

export type ClubStatus = (typeof clubStatuses)[number];

export const clubRoles = ["member", "admin"] as const;

export type ClubRole = (typeof clubRoles)[number];

export type ClubRecord = {
  id: string;
  name: string;
  slug: string;
  description: string;
  website: string | null;
  email: string | null;
  logo_url: string | null;
  parent_club_id: string | null;
  status: ClubStatus;
  created_by: string | null;
  created_at: string;
  updated_at: string;
};

export type ClubMembershipRecord = {
  id: string;
  club_id: string;
  user_id: string;
  role: ClubRole;
  status: ClubStatus;
  created_at: string;
  updated_at: string;
};

export type ClubAccess = {
  kind: "club-admin" | "club-member" | "no-access";
  club: ClubRecord;
  membership: ClubMembershipRecord;
};
