"use client";

import Link from "next/link";
import { useActionState } from "react";
import { loginAction, type FormActionState } from "@/app/actions/auth";
import { ActionFeedback } from "./action-feedback";

const initialState: FormActionState = {};

export function LoginForm({ passwordUpdated = false, next }: { passwordUpdated?: boolean; next?: string }) {
  const [state, formAction, isPending] = useActionState(
    loginAction,
    initialState,
  );

  return (
    <form action={formAction} className="mt-7 space-y-5">
      {next ? <input type="hidden" name="next" value={next} /> : null}
      {passwordUpdated ? (
        <p className="text-[14px] text-success" role="status">
          Your password has been updated. Sign in with your new password.
        </p>
      ) : null}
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
      <label className="block text-[14px] font-semibold text-navy">
        Password
        <input
          name="password"
          type="password"
          autoComplete="current-password"
          required
          maxLength={128}
          className="mt-2 min-h-12 w-full rounded-[4px] border border-line-strong px-3 text-[15px] font-normal text-navy focus:border-royal focus:outline-none"
        />
      </label>
      <ActionFeedback state={state} />
      <button
        type="submit"
        disabled={isPending}
        className="inline-flex min-h-12 w-full items-center justify-center rounded-[4px] bg-royal px-5 text-[15px] font-semibold text-white transition-colors hover:bg-royal-dark disabled:cursor-wait disabled:opacity-70 sm:w-auto"
      >
        {isPending ? "Signing in…" : "Sign in"}
      </button>
      <p>
        <Link
          href="/forgot-password"
          className="text-[14px] font-semibold text-royal underline-offset-4 hover:underline"
        >
          Forgot your password?
        </Link>
      </p>
    </form>
  );
}
