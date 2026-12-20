type ReissueRpcResult = {
  error: { message: string } | null;
};

type InvitationDeliveryResult = {
  error: string | null;
};

export type ReissuePlan = {
  flow: "invite" | "magiclink";
  tokenHash: string;
  expiresAt: string;
  redirectTo: string;
};

export type ReissuePreparation<T> =
  | { ok: true; value: T }
  | { ok: false; error: string };

export async function deliverInvitationAfterReissue<T>(
  prepare: () => Promise<ReissuePreparation<T>>,
  reissue: (prepared: T) => PromiseLike<ReissueRpcResult>,
  deliver: (prepared: T) => Promise<InvitationDeliveryResult>,
  mapDatabaseError: (message: string) => string,
): Promise<InvitationDeliveryResult> {
  const prepared = await prepare();
  if (!prepared.ok) {
    return { error: prepared.error };
  }

  const { error } = await reissue(prepared.value);
  if (error) {
    return { error: mapDatabaseError(error.message) };
  }

  return deliver(prepared.value);
}
