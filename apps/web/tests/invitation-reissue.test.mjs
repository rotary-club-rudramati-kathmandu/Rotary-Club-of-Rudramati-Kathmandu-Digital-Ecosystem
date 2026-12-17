import assert from "node:assert/strict";
import { test } from "node:test";
import { deliverInvitationAfterReissue } from "../lib/invitation-reissue.ts";
import { databaseErrorMessage } from "../lib/membership-action-errors.ts";

test("a cooldown rejection is returned without sending an invitation email", async () => {
  let deliveryCalls = 0;
  const result = await deliverInvitationAfterReissue(
    async () => ({
      error: { message: "invitation_reissue_cooldown" },
    }),
    async () => {
      deliveryCalls += 1;
      return { error: null };
    },
    databaseErrorMessage,
  );

  assert.deepEqual(result, {
    error:
      "This invitation was reissued recently. Please wait five minutes before requesting another link.",
  });
  assert.equal(deliveryCalls, 0);
});

test("an accepted reissue sends one invitation email", async () => {
  let deliveryCalls = 0;
  const result = await deliverInvitationAfterReissue(
    async () => ({ error: null }),
    async () => {
      deliveryCalls += 1;
      return { error: null };
    },
    () => "This should not be used.",
  );

  assert.deepEqual(result, { error: null });
  assert.equal(deliveryCalls, 1);
});
