"use client";

import { useActionState } from "react";
import {
  requestPasswordResetAction,
  resetPasswordAction,
  type FormActionState,
} from "@/app/actions/auth";
import { ActionFeedback } from "./action-feedback";

const initialState: FormActionState = {};

export function PasswordRecoveryRequestForm() {
  const [state, formAction, isPending] = useActionState(
    requestPasswordResetAction,
    initialState,
  );

  return (
    <form action={formAction} className="mt-7 space-y-5">
      <label className="block text-[14px] font-semibold text-navy">
        Email address
        <input
          name="email"
          type="email"
          autoComplete="email"
          required
          maxLength={254}
          className="mt-2 min-h-12 w-full rounded-[4px] border border-line-strong px-3 text-[15px] font-normal text-navy focus:border-royal focus:outline-none"
        />
      </label>
      <ActionFeedback state={state} />
      <button
        type="submit"
        disabled={isPending}
        className="inline-flex min-h-12 items-center justify-center rounded-[4px] bg-royal px-5 text-[15px] font-semibold text-white hover:bg-royal-dark disabled:cursor-wait disabled:opacity-70"
      >
        {isPending ? "Sending…" : "Send recovery link"}
      </button>
    </form>
  );
}

export function PasswordRecoveryForm() {
  const [state, formAction, isPending] = useActionState(
    resetPasswordAction,
    initialState,
  );

  return (
    <form action={formAction} className="mt-7 space-y-5">
      <label className="block text-[14px] font-semibold text-navy">
        New password
        <input
          name="password"
          type="password"
          autoComplete="new-password"
          required
          minLength={12}
          maxLength={128}
          className="mt-2 min-h-12 w-full rounded-[4px] border border-line-strong px-3 text-[15px] font-normal text-navy focus:border-royal focus:outline-none"
        />
      </label>
      <label className="block text-[14px] font-semibold text-navy">
        Confirm new password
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
        {isPending ? "Updating…" : "Update password"}
      </button>
    </form>
  );
}
