"use client";

import { useActionState } from "react";
import type {
  MembershipInvitation,
  MemberProfile,
} from "@rotary/shared";
import {
  createInvitationAction,
  decideMembershipAction,
  grantAdminRoleAction,
  reissueInvitationAction,
  revokeAdminRoleAction,
  revokeInvitationAction,
  revokeMemberAction,
  transferSuperAdminAction,
} from "@/app/actions/membership";
import type { FormActionState } from "@/app/actions/auth";
import { ActionFeedback } from "@/components/auth/action-feedback";

const initialState: FormActionState = {};

export function AdminInvitationForm() {
  const [state, formAction, isPending] = useActionState(
    createInvitationAction,
    initialState,
  );

  return (
    <form action={formAction} className="mt-5 grid gap-4 sm:grid-cols-[1fr_auto]">
      <label className="block text-[14px] font-semibold text-navy">
        Invite by email
        <input
          name="email"
          type="email"
          autoComplete="email"
          maxLength={254}
          required
          className="mt-2 min-h-12 w-full rounded-[4px] border border-line-strong bg-white px-3 text-[15px] font-normal text-navy focus:border-royal focus:outline-none"
        />
      </label>
      <button
        type="submit"
        disabled={isPending}
        className="mt-auto inline-flex min-h-12 items-center justify-center rounded-[4px] bg-royal px-5 text-[14px] font-semibold text-white hover:bg-royal-dark disabled:cursor-wait disabled:opacity-70 sm:min-w-[220px]"
      >
        {isPending ? "Sending…" : "Send member invitation"}
      </button>
      <div className="sm:col-span-2">
        <ActionFeedback state={state} />
      </div>
    </form>
  );
}

export function InvitationActions({
  invitation,
}: {
  invitation: MembershipInvitation;
}) {
  const [reissueState, reissueAction, reissuePending] = useActionState(
    reissueInvitationAction,
    initialState,
  );
  const [revokeState, revokeAction, revokePending] = useActionState(
    revokeInvitationAction,
    initialState,
  );
  const canReissue =
    invitation.status === "pending" || invitation.status === "expired";

  return (
    <div className="mt-4 sm:mt-0 sm:shrink-0">
      <div className="flex flex-wrap items-center gap-2">
        {canReissue ? (
          <form action={reissueAction}>
            <input
              type="hidden"
              name="invitationId"
              value={invitation.id}
            />
            <button
              type="submit"
              disabled={reissuePending}
              className="inline-flex min-h-10 items-center rounded-[4px] border border-line-strong px-3 text-[13px] font-semibold text-navy hover:border-navy disabled:opacity-70"
            >
              {reissuePending ? "Reissuing…" : "Reissue link"}
            </button>
          </form>
        ) : null}
        {invitation.status === "pending" ? (
          <form action={revokeAction}>
            <input
              type="hidden"
              name="invitationId"
              value={invitation.id}
            />
            <button
              type="submit"
              disabled={revokePending}
              className="inline-flex min-h-10 items-center rounded-[4px] border border-error/30 px-3 text-[13px] font-semibold text-error hover:border-error disabled:opacity-70"
            >
              {revokePending ? "Revoking…" : "Revoke"}
            </button>
          </form>
        ) : null}
      </div>
      <div className="mt-2 space-y-2">
        <ActionFeedback state={reissueState} />
        <ActionFeedback state={revokeState} />
      </div>
      {canReissue ? (
        <p className="mt-2 max-w-xs text-[12px] leading-relaxed text-muted">
          Reissuing is limited to once every five minutes and invalidates
          earlier invitation links. Only the newest email link will work.
        </p>
      ) : null}
    </div>
  );
}

export function ReinviteMemberForm({ email }: { email: string }) {
  const [state, formAction, isPending] = useActionState(
    createInvitationAction,
    initialState,
  );

  return (
    <form action={formAction} className="mt-3">
      <input type="hidden" name="email" value={email} />
      <button
        type="submit"
        disabled={isPending}
        className="inline-flex min-h-10 items-center rounded-[4px] border border-line-strong px-3 text-[13px] font-semibold text-navy hover:border-navy disabled:opacity-70"
      >
        {isPending ? "Sending…" : "Send new invitation"}
      </button>
      <div className="mt-2">
        <ActionFeedback state={state} />
      </div>
    </form>
  );
}

export function MembershipReviewActions({
  member,
}: {
  member: MemberProfile;
}) {
  const [state, formAction, isPending] = useActionState(
    decideMembershipAction,
    initialState,
  );

  return (
    <form action={formAction} className="mt-4 space-y-3">
      <input type="hidden" name="memberId" value={member.id} />
      <label className="block text-[13px] font-semibold text-navy">
        Optional review note
        <textarea
          name="reason"
          maxLength={1000}
          rows={2}
          className="mt-2 w-full rounded-[4px] border border-line-strong bg-white p-3 text-[14px] font-normal text-navy focus:border-royal focus:outline-none"
        />
      </label>
      <ActionFeedback state={state} />
      <div className="flex flex-wrap gap-2">
        <button
          type="submit"
          name="decision"
          value="approved"
          disabled={isPending}
          className="inline-flex min-h-10 items-center rounded-[4px] bg-royal px-4 text-[13px] font-semibold text-white hover:bg-royal-dark disabled:opacity-70"
        >
          {isPending ? "Saving…" : "Approve"}
        </button>
        <button
          type="submit"
          name="decision"
          value="rejected"
          disabled={isPending}
          className="inline-flex min-h-10 items-center rounded-[4px] border border-line-strong px-4 text-[13px] font-semibold text-navy hover:border-navy disabled:opacity-70"
        >
          Decline
        </button>
      </div>
    </form>
  );
}

export function MemberAdministrativeActions({
  member,
  isSuperAdmin,
}: {
  member: MemberProfile;
  isSuperAdmin: boolean;
}) {
  const [revokeState, revokeAction, revokePending] = useActionState(
    revokeMemberAction,
    initialState,
  );
  const [grantState, grantAction, grantPending] = useActionState(
    grantAdminRoleAction,
    initialState,
  );
  const [revokeAdminState, revokeAdminAction, revokeAdminPending] =
    useActionState(revokeAdminRoleAction, initialState);
  const [transferState, transferAction, transferPending] = useActionState(
    transferSuperAdminAction,
    initialState,
  );

  return (
    <div className="mt-4 sm:mt-0 sm:shrink-0">
      <div className="flex flex-wrap items-center gap-2">
        {member.status === "active" && member.role === "member" ? (
          <form action={revokeAction}>
            <input type="hidden" name="memberId" value={member.id} />
            <button
              type="submit"
              disabled={revokePending}
              className="inline-flex min-h-10 items-center rounded-[4px] border border-error/30 px-3 text-[13px] font-semibold text-error hover:border-error disabled:opacity-70"
            >
              {revokePending ? "Revoking…" : "Revoke membership"}
            </button>
          </form>
        ) : null}
        {isSuperAdmin &&
        member.status === "active" &&
        member.role === "member" ? (
          <form action={grantAction}>
            <input type="hidden" name="memberId" value={member.id} />
            <button
              type="submit"
              disabled={grantPending}
              className="inline-flex min-h-10 items-center rounded-[4px] border border-line-strong px-3 text-[13px] font-semibold text-navy hover:border-navy disabled:opacity-70"
            >
              {grantPending ? "Saving…" : "Grant administrator"}
            </button>
          </form>
        ) : null}
        {isSuperAdmin &&
        member.status === "active" &&
        member.role === "admin" ? (
          <form action={revokeAdminAction}>
            <input type="hidden" name="memberId" value={member.id} />
            <button
              type="submit"
              disabled={revokeAdminPending}
              className="inline-flex min-h-10 items-center rounded-[4px] border border-line-strong px-3 text-[13px] font-semibold text-navy hover:border-navy disabled:opacity-70"
            >
              {revokeAdminPending ? "Saving…" : "Revoke administrator"}
            </button>
          </form>
        ) : null}
      </div>
      <div className="mt-2 space-y-2">
        <ActionFeedback state={revokeState} />
        <ActionFeedback state={grantState} />
        <ActionFeedback state={revokeAdminState} />
      </div>
      {isSuperAdmin && member.status === "active" && member.role === "admin" ? (
        <details className="mt-3">
          <summary className="cursor-pointer py-1 text-[13px] font-semibold text-royal">
            Transfer Super Admin authority
          </summary>
          <form action={transferAction} className="mt-2">
            <input type="hidden" name="memberId" value={member.id} />
            <button
              type="submit"
              disabled={transferPending}
              className="inline-flex min-h-10 items-center rounded-[4px] bg-navy px-3 text-[13px] font-semibold text-white hover:bg-navy-soft disabled:opacity-70"
            >
              {transferPending ? "Transferring…" : "Transfer to this admin"}
            </button>
            <ActionFeedback state={transferState} />
          </form>
        </details>
      ) : null}
    </div>
  );
}
