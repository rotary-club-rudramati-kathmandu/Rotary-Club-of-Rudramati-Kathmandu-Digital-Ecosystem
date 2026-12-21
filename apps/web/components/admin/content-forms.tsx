"use client";

import { useActionState, useState } from "react";
import { MediaPicker } from "@/components/admin/media-picker";
import type {
  AnnouncementRecord,
  EventRecord,
  NewsArticleRecord,
  ProjectRecord,
} from "@rotary/shared";
import type { FormActionState } from "@/app/actions/auth";
import {
  deleteContentAction,
  saveAnnouncementAction,
  saveEventAction,
  saveNewsAction,
  saveProjectAction,
  uploadMediaAction,
} from "@/app/actions/content";
import { ActionFeedback } from "@/components/auth/action-feedback";

const initial: FormActionState = {};

const inputClass =
  "mt-1.5 min-h-11 w-full rounded-[4px] border border-line-strong bg-white px-3 text-[14px] font-normal text-navy focus:border-royal focus:outline-none";
const labelClass = "block text-[13px] font-semibold text-navy";
const primaryButton =
  "inline-flex min-h-11 items-center justify-center rounded-[4px] bg-royal px-5 text-[14px] font-semibold text-white hover:bg-royal-dark disabled:cursor-wait disabled:opacity-70";

function Select({
  name,
  label,
  defaultValue,
}: {
  name: string;
  label: string;
  defaultValue: string;
}) {
  return (
    <label className={labelClass}>
      {label}
      <select name={name} defaultValue={defaultValue} className={inputClass}>
        <option value="draft">Draft</option>
        <option value="published">Published</option>
        <option value="archived">Archived</option>
      </select>
    </label>
  );
}

function VisibilitySelect({ defaultValue }: { defaultValue: string }) {
  return (
    <label className={labelClass}>
      Visibility
      <select name="visibility" defaultValue={defaultValue} className={inputClass}>
        <option value="public">Public (website and members)</option>
        <option value="members">Members only</option>
      </select>
    </label>
  );
}

function StatusFields({
  status,
  visibility,
}: {
  status: string;
  visibility: string;
}) {
  return (
    <div className="rounded-card border border-line bg-paper p-4">
      <p className="text-[12px] font-bold uppercase tracking-[0.08em] text-muted">Publishing</p>
      <p className="mt-1 text-[12px] leading-relaxed text-muted">Choose who can see this item and whether it is live.</p>
      <div className="mt-4 grid gap-4 sm:grid-cols-2">
        <Select name="status" label="Status" defaultValue={status} />
        <VisibilitySelect defaultValue={visibility} />
      </div>
    </div>
  );
}

function TextField({
  name,
  label,
  defaultValue = "",
  required = true,
  maxLength,
  placeholder,
  type = "text",
}: {
  name: string;
  label: string;
  defaultValue?: string;
  required?: boolean;
  maxLength?: number;
  placeholder?: string;
  type?: string;
}) {
  return (
    <label className={labelClass}>
      {label}
      <input
        name={name}
        type={type}
        defaultValue={defaultValue}
        required={required}
        maxLength={maxLength}
        placeholder={placeholder}
        className={inputClass}
      />
    </label>
  );
}

function ImageUrlField({
  name,
  label,
  defaultValue = "",
  placeholder,
}: {
  name: string;
  label: string;
  defaultValue?: string;
  placeholder?: string;
}) {
  const [value, setValue] = useState(defaultValue);
  const [open, setOpen] = useState(false);
  const hasImage = /^https?:\/\//.test(value) || value.startsWith("/");

  return (
    <div className="space-y-2">
      <label className={labelClass}>
        {label}
        <input
          name={name}
          type="text"
          value={value}
          onChange={(e) => setValue(e.target.value)}
          maxLength={1000}
          placeholder={placeholder}
          className={inputClass}
        />
      </label>
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="inline-flex min-h-9 items-center rounded-[4px] border border-line-strong px-3 text-[12px] font-semibold text-navy hover:border-navy"
        >
          Select from Media Library
        </button>
        {value ? (
          <button
            type="button"
            onClick={() => setValue("")}
            className="inline-flex min-h-9 items-center rounded-[4px] border border-line-strong px-3 text-[12px] font-semibold text-muted hover:border-navy hover:text-navy"
          >
            Clear image
          </button>
        ) : null}
        <a href="/admin/media" target="_blank" rel="noreferrer" className="text-[12px] font-semibold text-royal hover:underline">
          Open Media Library
        </a>
      </div>
      {hasImage ? (
        <div className="overflow-hidden rounded-[6px] border border-line bg-paper p-2">
          <img src={value} alt="Selected image preview" loading="lazy" className="h-40 w-full rounded-[4px] object-cover sm:h-48" />
          <p className="mt-2 break-all text-[11px] text-muted">{value}</p>
        </div>
      ) : (
        <p className="text-[12px] leading-relaxed text-muted">No image selected. You can paste a URL or choose an uploaded image.</p>
      )}
      {open ? <MediaPicker value={value} onSelect={(url) => { setValue(url); setOpen(false); }} onClose={() => setOpen(false)} /> : null}
    </div>
  );
}

function TextArea({
  name,
  label,
  defaultValue = "",
  rows = 4,
  required = true,
  maxLength,
}: {
  name: string;
  label: string;
  defaultValue?: string;
  rows?: number;
  required?: boolean;
  maxLength?: number;
}) {
  return (
    <label className={labelClass}>
      {label}
      <textarea
        name={name}
        defaultValue={defaultValue}
        rows={rows}
        required={required}
        maxLength={maxLength}
        className={`${inputClass} py-2.5`}
      />
    </label>
  );
}

function Checkbox({
  name,
  label,
  defaultChecked,
}: {
  name: string;
  label: string;
  defaultChecked?: boolean;
}) {
  return (
    <label className="flex items-center gap-2 text-[13px] font-semibold text-navy">
      <input
        type="checkbox"
        name={name}
        defaultChecked={defaultChecked}
        className="size-4 accent-[#17458f]"
      />
      {label}
    </label>
  );
}

function FormActions({ isPending, label }: { isPending: boolean; label: string }) {
  return (
    <div className="flex flex-wrap items-center gap-3 border-t border-line pt-4">
      <button type="submit" disabled={isPending} className={primaryButton}>
        {isPending ? "Saving…" : label}
      </button>
      <span className="text-[12px] text-muted">You can review the result after save.</span>
    </div>
  );
}

function PublishHint() {
  return (
    <p className="text-[12px] leading-relaxed text-muted">
      Saving validates the form on the server. <span className="font-semibold text-navy">Published</span> makes the record visible according to its visibility setting. <span className="font-semibold text-navy">Draft</span> keeps it private.
    </p>
  );
}

export function ProjectForm({ project, clubId = null, clubSlug = null }: { project?: ProjectRecord; clubId?: string | null; clubSlug?: string | null }) {
  const [state, action, pending] = useActionState(saveProjectAction, initial);
  return (
    <form action={action} className="grid gap-4">
      {project ? <input type="hidden" name="id" value={project.id} /> : null}
      {clubId ? <input type="hidden" name="clubId" value={clubId} /> : null}
      {clubSlug ? <input type="hidden" name="clubSlug" value={clubSlug} /> : null}
      <div className="grid gap-4 sm:grid-cols-2">
        <TextField name="title" label="Title" defaultValue={project?.title} maxLength={160} />
        <TextField
          name="slug"
          label="Slug (optional)"
          defaultValue={project?.slug}
          required={false}
          maxLength={120}
          placeholder="Generated from the title"
        />
      </div>
      <TextArea name="summary" label="Summary" defaultValue={project?.summary} rows={2} maxLength={600} />
      <TextArea name="body" label="Full description" defaultValue={project?.body} rows={8} required={false} maxLength={20000} />
      <div className="grid gap-4 sm:grid-cols-3">
        <TextField name="category" label="Category" defaultValue={project?.category ?? "Community Service"} maxLength={80} />
        <TextField name="location" label="Location" defaultValue={project?.location ?? ""} required={false} maxLength={200} />
        <TextField name="projectDate" label="Project date" type="date" defaultValue={project?.project_date ?? ""} required={false} />
      </div>
      <ImageUrlField
        name="imageUrl"
        label="Image (optional)"
        defaultValue={project?.image_url ?? ""}
        placeholder="Paste an image URL or select from the Media Library"
      />
      <StatusFields status={project?.status ?? "draft"} visibility={project?.visibility ?? "public"} />
      <Checkbox name="featured" label="Feature this project" defaultChecked={project?.featured} />
      <ActionFeedback state={state} />
      <PublishHint />
      <FormActions isPending={pending} label={project ? "Update project" : "Create project"} />
    </form>
  );
}

export function NewsForm({ article, clubId = null, clubSlug = null }: { article?: NewsArticleRecord; clubId?: string | null; clubSlug?: string | null }) {
  const [state, action, pending] = useActionState(saveNewsAction, initial);
  return (
    <form action={action} className="grid gap-4">
      {article ? <input type="hidden" name="id" value={article.id} /> : null}
      {clubId ? <input type="hidden" name="clubId" value={clubId} /> : null}
      {clubSlug ? <input type="hidden" name="clubSlug" value={clubSlug} /> : null}
      <div className="grid gap-4 sm:grid-cols-2">
        <TextField name="title" label="Title" defaultValue={article?.title} maxLength={160} />
        <TextField
          name="slug"
          label="Slug (optional)"
          defaultValue={article?.slug}
          required={false}
          maxLength={120}
          placeholder="Generated from the title"
        />
      </div>
      <TextArea name="summary" label="Summary" defaultValue={article?.summary} rows={2} maxLength={600} />
      <TextArea name="body" label="Article body" defaultValue={article?.body} rows={10} required={false} maxLength={20000} />
      <div className="grid gap-4 sm:grid-cols-2">
        <TextField name="category" label="Category" defaultValue={article?.category ?? "Club News"} maxLength={80} />
        <ImageUrlField
          name="imageUrl"
          label="Cover image (optional)"
          defaultValue={article?.cover_image_url ?? ""}
          placeholder="Paste an image URL or select from the Media Library"
        />
      </div>
      <StatusFields status={article?.status ?? "draft"} visibility={article?.visibility ?? "public"} />
      <ActionFeedback state={state} />
      <PublishHint />
      <FormActions isPending={pending} label={article ? "Update article" : "Create article"} />
    </form>
  );
}

export function EventForm({ event, clubId = null, clubSlug = null }: { event?: EventRecord; clubId?: string | null; clubSlug?: string | null }) {
  const [state, action, pending] = useActionState(saveEventAction, initial);
  return (
    <form action={action} className="grid gap-4">
      {event ? <input type="hidden" name="id" value={event.id} /> : null}
      {clubId ? <input type="hidden" name="clubId" value={clubId} /> : null}
      {clubSlug ? <input type="hidden" name="clubSlug" value={clubSlug} /> : null}
      <div className="grid gap-4 sm:grid-cols-2">
        <TextField name="title" label="Title" defaultValue={event?.title} maxLength={160} />
        <TextField
          name="slug"
          label="Slug (optional)"
          defaultValue={event?.slug}
          required={false}
          maxLength={120}
          placeholder="Generated from the title"
        />
      </div>
      <TextArea name="description" label="Description" defaultValue={event?.description} rows={5} maxLength={4000} />
      <TextField name="location" label="Location" defaultValue={event?.location ?? ""} required={false} maxLength={300} />
      <div className="grid gap-4 sm:grid-cols-2">
        <TextField
          name="startsAt"
          label="Starts (local time)"
          type="datetime-local"
          defaultValue={event ? event.starts_at.slice(0, 16) : ""}
        />
        <TextField
          name="endsAt"
          label="Ends (optional)"
          type="datetime-local"
          defaultValue={event?.ends_at ? event.ends_at.slice(0, 16) : ""}
          required={false}
        />
      </div>
      <StatusFields status={event?.status ?? "draft"} visibility={event?.visibility ?? "public"} />
      <ActionFeedback state={state} />
      <PublishHint />
      <FormActions isPending={pending} label={event ? "Update event" : "Create event"} />
    </form>
  );
}

export function AnnouncementForm({
  announcement,
  clubId = null,
  clubSlug = null,
}: {
  announcement?: AnnouncementRecord;
  clubId?: string | null;
  clubSlug?: string | null;
}) {
  const [state, action, pending] = useActionState(
    saveAnnouncementAction,
    initial,
  );
  return (
    <form action={action} className="grid gap-4">
      {announcement ? <input type="hidden" name="id" value={announcement.id} /> : null}
      {clubId ? <input type="hidden" name="clubId" value={clubId} /> : null}
      {clubSlug ? <input type="hidden" name="clubSlug" value={clubSlug} /> : null}
      <TextField name="title" label="Title" defaultValue={announcement?.title} maxLength={160} />
      <TextArea name="body" label="Message" defaultValue={announcement?.body} rows={5} maxLength={4000} />
      <StatusFields status={announcement?.status ?? "draft"} visibility={announcement?.visibility ?? "public"} />
      <Checkbox name="pinned" label="Pin to the top" defaultChecked={announcement?.pinned} />
      <ActionFeedback state={state} />
      <PublishHint />
      <FormActions isPending={pending} label={announcement ? "Update announcement" : "Create announcement"} />
    </form>
  );
}

export function DeleteContentButton({
  id,
  kind,
  clubId = null,
  clubSlug = null,
}: {
  id: string;
  kind: "projects" | "news_articles" | "announcements" | "events";
  clubId?: string | null;
  clubSlug?: string | null;
}) {
  const [state, action, pending] = useActionState(deleteContentAction, initial as FormActionState);
  const kindLabel = {
    projects: "project",
    news_articles: "news article",
    announcements: "announcement",
    events: "event",
  }[kind];
  return (
    <form
      action={action}
      onSubmit={(event) => {
        if (!window.confirm(`Delete this ${kindLabel} permanently?`)) {
          event.preventDefault();
        }
      }}
      className="inline"
    >
      <input type="hidden" name="id" value={id} />
      <input type="hidden" name="kind" value={kind} />
      {clubId ? <input type="hidden" name="clubId" value={clubId} /> : null}
      {clubSlug ? <input type="hidden" name="clubSlug" value={clubSlug} /> : null}
      <button
        type="submit"
        disabled={pending}
        aria-label={`Delete ${kindLabel}`}
        className="inline-flex min-h-9 items-center rounded-[4px] border border-error/30 px-3 text-[12px] font-semibold text-error hover:border-error disabled:opacity-70"
      >
        {pending ? "Deleting…" : `Delete ${kindLabel}`}
      </button>
      <ActionFeedback state={state} />
    </form>
  );
}

export function MediaUploadForm() {
  const [state, action, pending] = useActionState(uploadMediaAction, initial);
  return (
    <form action={action} className="grid gap-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <TextField name="title" label="Title" maxLength={160} />
        <TextField name="altText" label="Alt text" required={false} maxLength={300} />
      </div>
      <label className={labelClass}>
        Image file (JPEG, PNG, WebP or GIF; max 5 MB)
        <input
          type="file"
          name="file"
          accept="image/jpeg,image/png,image/webp,image/gif"
          required
          className="mt-1.5 block w-full rounded-[4px] border border-line-strong bg-white p-2 text-[14px] text-navy"
        />
      </label>
      <ActionFeedback state={state} />
      <div>
        <FormActions isPending={pending} label="Upload image" />
      </div>
    </form>
  );
}
