"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import type { EmailContact } from "@rotary/shared";
import { addEmailContactAction, removeEmailContactAction } from "@/app/actions/email-contacts";
import type { FormActionState } from "@/app/actions/auth";
import { AdminAlert } from "@/components/admin/admin-alert";

const initialState: FormActionState = {};

function Feedback({ state }: { state: FormActionState }) {
  if (state.error) {
    return (
      <div className="mt-3" role="alert">
        <AdminAlert>{state.error}</AdminAlert>
      </div>
    );
  }
  if (state.message) {
    return (
      <div className="mt-3" aria-live="polite">
        <AdminAlert tone="info">{state.message}</AdminAlert>
      </div>
    );
  }
  return null;
}

export function AddEmailContactForm() {
  const [state, formAction, isPending] = useActionState(addEmailContactAction, initialState);
  const formRef = useRef<HTMLFormElement>(null);

  useEffect(() => {
    if (state.message) {
      formRef.current?.reset();
    }
  }, [state.message]);

  return (
    <form ref={formRef} action={formAction} className="mt-5 grid gap-4 sm:grid-cols-[1fr_auto]">
      <label className="block text-[14px] font-semibold text-navy">
        Email address
        <input
          name="email"
          type="email"
          autoComplete="email"
          inputMode="email"
          maxLength={254}
          required
          className="mt-2 min-h-12 w-full rounded-[4px] border border-line-strong bg-white px-3 text-[15px] font-normal text-navy focus:border-royal focus:outline-none"
          placeholder="name@example.org"
        />
      </label>
      <button
        type="submit"
        disabled={isPending}
        className="mt-auto inline-flex min-h-12 items-center justify-center rounded-[4px] bg-royal px-5 text-[14px] font-semibold text-white hover:bg-royal-dark disabled:cursor-wait disabled:opacity-70 sm:min-w-[180px]"
      >
        {isPending ? "Adding…" : "Add email address"}
      </button>
      <div className="sm:col-span-2">
        <Feedback state={state} />
      </div>
    </form>
  );
}

export function EmailContactRowActions({ contact }: { contact: EmailContact }) {
  const [open, setOpen] = useState(false);
  const [state, formAction, isPending] = useActionState(removeEmailContactAction, initialState);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const removeButtonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) {
      dialog.showModal();
    }
    if (!open && dialog.open) {
      dialog.close();
    }
  }, [open]);

  useEffect(() => {
    if (!state.message) return;
    const dialog = dialogRef.current;
    if (dialog?.open) dialog.close();
  }, [state.message]);

  return (
    <div>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="inline-flex min-h-10 items-center gap-2 rounded-[4px] border border-error/30 px-3 text-[13px] font-semibold text-error hover:border-error hover:bg-error/[0.03] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-error/30"
        aria-haspopup="dialog"
        aria-controls={`remove-contact-${contact.id}`}
      >
        <svg aria-hidden="true" viewBox="0 0 20 20" className="size-4" fill="none" stroke="currentColor" strokeWidth="1.6">
          <path d="M4 6h12" strokeLinecap="round" />
          <path d="M7 6V4.5h6V6" strokeLinecap="round" />
          <path d="M6.5 6l.7 9h5.6l.7-9" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M8.5 9v4M11.5 9v4" strokeLinecap="round" />
        </svg>
        Remove
      </button>

      <dialog
        ref={dialogRef}
        id={`remove-contact-${contact.id}`}
        aria-labelledby={`remove-contact-title-${contact.id}`}
        aria-describedby={`remove-contact-body-${contact.id}`}
        className="m-auto w-[min(32rem,calc(100vw-2rem))] rounded-card border border-line bg-white p-0 text-navy backdrop:bg-navy/35"
        onCancel={(event) => {
          if (isPending) {
            event.preventDefault();
            return;
          }
          setOpen(false);
        }}
        onClose={() => setOpen(false)}
      >
        <div className="p-6">
          <p className="text-[12px] font-bold uppercase tracking-[0.08em] text-muted">Confirm removal</p>
          <h3 id={`remove-contact-title-${contact.id}`} className="mt-2 text-[20px] font-bold text-navy">
            Remove email address?
          </h3>
          <p id={`remove-contact-body-${contact.id}`} className="mt-3 text-[14px] leading-relaxed text-body">
            Are you sure you want to remove <span className="font-semibold text-navy break-all">{contact.email}</span>? This action will remove this address from the admin email contacts list. It will not delete any associated member account or historical email records.
          </p>

          <div className="mt-6 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
            <button
              type="button"
              onClick={() => setOpen(false)}
              disabled={isPending}
              className="inline-flex min-h-11 items-center justify-center rounded-[4px] border border-line-strong px-4 text-[14px] font-semibold text-navy hover:border-navy disabled:opacity-60"
            >
              Cancel
            </button>
            <form
              action={formAction}
              onSubmit={() => {
                // keep dialog open until action resolves; state effect closes on success
              }}
            >
              <input type="hidden" name="id" value={contact.id} />
              <button
                ref={removeButtonRef}
                type="submit"
                disabled={isPending}
                className="inline-flex min-h-11 w-full items-center justify-center rounded-[4px] bg-error px-4 text-[14px] font-semibold text-white hover:opacity-90 disabled:cursor-wait disabled:opacity-70 sm:w-auto"
              >
                {isPending ? "Removing…" : "Remove email address"}
              </button>
            </form>
          </div>

          <Feedback state={state} />
        </div>
      </dialog>
    </div>
  );
}
