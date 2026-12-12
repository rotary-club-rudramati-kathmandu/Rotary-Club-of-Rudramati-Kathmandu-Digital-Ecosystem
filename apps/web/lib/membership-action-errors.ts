export function databaseErrorMessage(message: string) {
  if (message.includes("not_authorized")) {
    return "You do not have permission to perform this action.";
  }
  if (message.includes("invitation_reissue_cooldown")) {
    return "This invitation was reissued recently. Please wait five minutes before requesting another link.";
  }
  if (message.includes("account_already_exists")) {
    return "This email address already has an active or pending membership.";
  }
  if (message.includes("invitation_already_pending")) {
    return "This email address already has a pending invitation. Reissue the existing invitation instead.";
  }
  if (
    message.includes("invitation_not_reissuable") ||
    message.includes("invitation_not_revocable")
  ) {
    return "This invitation can no longer be changed.";
  }
  if (message.includes("membership_not_pending")) {
    return "This membership has already been reviewed.";
  }
  if (message.includes("self_approval_forbidden")) {
    return "You cannot approve or reject your own membership.";
  }
  return "The request could not be completed. Refresh the page and try again.";
}
