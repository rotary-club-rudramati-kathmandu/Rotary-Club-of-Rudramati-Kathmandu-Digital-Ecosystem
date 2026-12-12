"use client";

import { useActionState } from "react";
import { acceptInvitationAction, type FormActionState } from "@/app/actions/auth";
import { ActionFeedback } from "./action-feedback";

const initialState: FormActionState = {};

export function InvitationAcceptanceForm() {
  const [state, formAction, isPending] = useActionState(
    acceptInvitationAction,
    initialState,
  );

  return (
    <form action={formAction} className="mt-7 space-y-5">
      <label className="block text-[14px] font-semibold text-navy">
        Your name
        <input
          name="displayName"
          type="text"
          autoComplete="name"
          required
          minLength={1}
          maxLength={120}
          className="mt-2 min-h-12 w-full rounded-[4px] border border-line-strong px-3 text-[15px] font-normal text-navy focus:border-royal focus:outline-none"
        />
      </label>
      <label className="block text-[14px] font-semibold text-navy">
        Create a password
        <input
          name="password"
          type="password"
          autoComplete="new-password"
          required
          minLength={12}
          maxLength={128}
          aria-describedby="password-requirement"
          className="mt-2 min-h-12 w-full rounded-[4px] border border-line-strong px-3 text-[15px] font-normal text-navy focus:border-royal focus:outline-none"
        />
      </label>
      <p id="password-requirement" className="-mt-3 text-[12px] text-muted">
        Use at least 12 characters.
      </p>
      <label className="block text-[14px] font-semibold text-navy">
        Confirm password
        <input
          name="confirmPassword"
          type="password"
          autoComplete="new-password"
          required
          minLength={12}
          maxLength={128}
          className="mt-2 min-h-12 w-full rounded-[4px] border border-line-strong px-3 text-[15px] font-normal text-navy focus:border-royal focus:outline-none"
        />
      </label>
      <ActionFeedback state={state} />
      <button
        type="submit"
        disabled={isPending}
        className="inline-flex min-h-12 items-center justify-center rounded-[4px] bg-royal px-5 text-[15px] font-semibold text-white hover:bg-royal-dark disabled:cursor-wait disabled:opacity-70"
      >
        {isPending ? "Creating account…" : "Complete invitation"}
      </button>
    </form>
  );
}
