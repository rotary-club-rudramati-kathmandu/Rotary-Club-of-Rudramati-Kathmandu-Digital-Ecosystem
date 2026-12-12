type ReissueRpcResult = {
  error: { message: string } | null;
};

type InvitationDeliveryResult = {
  error: string | null;
};

export async function deliverInvitationAfterReissue(
  reissue: () => PromiseLike<ReissueRpcResult>,
  deliver: () => Promise<InvitationDeliveryResult>,
  mapDatabaseError: (message: string) => string,
): Promise<InvitationDeliveryResult> {
  const { error } = await reissue();
  if (error) {
    return { error: mapDatabaseError(error.message) };
  }

  return deliver();
}
