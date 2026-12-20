import { z } from "zod";
import { contentStatuses, contentVisibilities } from "../types/content";

const optionalText = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .optional()
    .transform((value) => (value && value.length > 0 ? value : null));

const slugSchema = z
  .string()
  .trim()
  .toLowerCase()
  .max(120)
  .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "Use lowercase letters, numbers and hyphens.");

const contentBase = {
  id: z.string().uuid().optional(),
  title: z.string().trim().min(1).max(160),
  summary: z.string().trim().min(1).max(600),
  body: z.string().trim().max(20000).default(""),
  status: z.enum(contentStatuses).default("draft"),
  visibility: z.enum(contentVisibilities).default("public"),
  imageUrl: optionalText(1000),
};

export const projectFormSchema = z.object({
  ...contentBase,
  slug: slugSchema.optional().or(z.literal("")),
  category: z.string().trim().min(1).max(80).default("Community Service"),
  location: optionalText(200),
  projectDate: optionalText(10),
  featured: z.boolean().default(false),
});

export const newsFormSchema = z.object({
  ...contentBase,
  slug: slugSchema.optional().or(z.literal("")),
  category: z.string().trim().min(1).max(80).default("Club News"),
});

export const announcementFormSchema = z.object({
  id: z.string().uuid().optional(),
  title: z.string().trim().min(1).max(160),
  body: z.string().trim().min(1).max(4000),
  status: z.enum(contentStatuses).default("draft"),
  visibility: z.enum(contentVisibilities).default("public"),
  pinned: z.boolean().default(false),
});

export const eventFormSchema = z
  .object({
    id: z.string().uuid().optional(),
    slug: slugSchema.optional().or(z.literal("")),
    title: z.string().trim().min(1).max(160),
    description: z.string().trim().min(1).max(4000),
    location: optionalText(300),
    startsAt: z.string().trim().min(1),
    endsAt: optionalText(40),
    status: z.enum(contentStatuses).default("draft"),
    visibility: z.enum(contentVisibilities).default("public"),
  })
  .refine(
    (value) => {
      const start = new Date(value.startsAt).getTime();
      if (Number.isNaN(start)) return false;
      if (!value.endsAt) return true;
      const end = new Date(value.endsAt).getTime();
      return !Number.isNaN(end) && end >= start;
    },
    { path: ["endsAt"], message: "End time must be after the start time." },
  );

export const mediaUploadMetaSchema = z.object({
  title: z.string().trim().min(1).max(160),
  altText: z.string().trim().max(300).default(""),
});

export type ProjectFormInput = z.infer<typeof projectFormSchema>;
export type NewsFormInput = z.infer<typeof newsFormSchema>;
export type AnnouncementFormInput = z.infer<typeof announcementFormSchema>;
export type EventFormInput = z.infer<typeof eventFormSchema>;
