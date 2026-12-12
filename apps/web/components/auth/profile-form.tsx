"use client";

import { useActionState } from "react";
import { updateProfileAction } from "@/app/actions/membership";
import type { FormActionState } from "@/app/actions/auth";
import { ActionFeedback } from "./action-feedback";

const initialState: FormActionState = {};

export function MemberProfileForm({
  displayName,
}: {
  displayName: string;
}) {
  const [state, formAction, isPending] = useActionState(
    updateProfileAction,
    initialState,
  );

  return (
    <form action={formAction} className="mt-6 space-y-4">
      <label className="block text-[14px] font-semibold text-navy">
        Display name
        <input
          name="displayName"
          defaultValue={displayName}
          autoComplete="name"
          required
          minLength={1}
          maxLength={120}
          className="mt-2 min-h-12 w-full rounded-[4px] border border-line-strong px-3 text-[15px] font-normal text-navy focus:border-royal focus:outline-none"
        />
      </label>
      <ActionFeedback state={state} />
      <button
        type="submit"
        disabled={isPending}
        className="inline-flex min-h-11 items-center justify-center rounded-[4px] bg-royal px-5 text-[14px] font-semibold text-white hover:bg-royal-dark disabled:cursor-wait disabled:opacity-70"
      >
        {isPending ? "Saving…" : "Save profile"}
      </button>
    </form>
  );
}
