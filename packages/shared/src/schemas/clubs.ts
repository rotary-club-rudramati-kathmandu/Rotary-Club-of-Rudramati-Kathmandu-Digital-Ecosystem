import { z } from "zod";
import { clubRoles, clubStatuses } from "../types/clubs";

export const clubSlugSchema = z
  .string()
  .trim()
  .toLowerCase()
  .max(120)
  .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "Use lowercase letters, numbers and hyphens.");

export const clubFormSchema = z.object({
  name: z.string().trim().min(1).max(160),
  slug: clubSlugSchema,
  description: z.string().trim().max(2000).default(""),
  website: z.string().trim().url().optional().or(z.literal("")),
  email: z.string().trim().email().max(254).optional().or(z.literal("")),
  parent_club_id: z.string().uuid().optional().nullable(),
});

export const clubMembershipSchema = z.object({
  club_id: z.string().uuid(),
  user_id: z.string().uuid(),
  role: z.enum(clubRoles).default("member"),
  status: z.enum(clubStatuses).default("active"),
});

export type ClubFormInput = z.infer<typeof clubFormSchema>;
export type ClubMembershipInput = z.infer<typeof clubMembershipSchema>;
