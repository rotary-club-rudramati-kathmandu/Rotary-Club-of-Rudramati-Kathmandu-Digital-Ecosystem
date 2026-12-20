import assert from "node:assert/strict";
import { test } from "node:test";
import { deliverInvitationAfterReissue } from "../lib/invitation-reissue.ts";
import { databaseErrorMessage } from "../lib/membership-action-errors.ts";
import { resolveActionSiteOrigin } from "../lib/site-origin.ts";

const plan = {
  flow: "invite",
  tokenHash: "a".repeat(64),
  expiresAt: "2026-01-01T00:00:00.000Z",
  redirectTo: "https://club.example.org/auth/callback?invitation=test-token",
};

test("a preflight failure prevents token rotation and delivery", async () => {
  const events = [];
  const result = await deliverInvitationAfterReissue(
    async () => {
      events.push("prepare");
      return {
        ok: false,
        error:
          "An unconfirmed account already exists for this email. It has not been deleted. Review or recover that account before sending another invitation.",
      };
    },
    async () => {
      events.push("reissue");
      return { error: null };
    },
    async () => {
      events.push("deliver");
      return { error: null };
    },
    databaseErrorMessage,
  );

  assert.deepEqual(result, {
    error:
      "An unconfirmed account already exists for this email. It has not been deleted. Review or recover that account before sending another invitation.",
  });
  assert.deepEqual(events, ["prepare"]);
});

test("an invalid production site origin blocks reissue before preflight", async () => {
  const origin = resolveActionSiteOrigin(null, { NODE_ENV: "production" });
  assert.equal(origin.ok, false);
  if (origin.ok) {
    assert.fail("Expected production origin resolution to fail.");
  }

  let preflightCalls = 0;
  let reissueCalls = 0;
  let deliveryCalls = 0;
  const result = await deliverInvitationAfterReissue(
    async () => {
      const siteOrigin = resolveActionSiteOrigin(null, {
        NODE_ENV: "production",
      });
      if (!siteOrigin.ok) {
        return { ok: false, error: siteOrigin.error };
      }

      preflightCalls += 1;
      return { ok: true, value: plan };
    },
    async () => {
      reissueCalls += 1;
      return { error: null };
    },
    async () => {
      deliveryCalls += 1;
      return { error: null };
    },
    databaseErrorMessage,
  );

  assert.deepEqual(result, { error: origin.error });
  assert.equal(preflightCalls, 0);
  assert.equal(reissueCalls, 0);
  assert.equal(deliveryCalls, 0);
});

test("a cooldown rejection is returned without sending an invitation email", async () => {
  const events = [];
  let deliveryCalls = 0;
  const result = await deliverInvitationAfterReissue(
    async () => {
      events.push("prepare");
      return { ok: true, value: plan };
    },
    async (prepared) => {
      events.push(`reissue:${prepared.tokenHash}`);
      return {
        error: { message: "invitation_reissue_cooldown" },
      };
    },
    async () => {
      events.push("deliver");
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
  assert.deepEqual(events, ["prepare", `reissue:${plan.tokenHash}`]);
});

test("an accepted reissue prepares before rotating and sends one invitation email", async () => {
  const events = [];
  let deliveryCalls = 0;
  const result = await deliverInvitationAfterReissue(
    async () => {
      events.push("prepare");
      return { ok: true, value: plan };
    },
    async (prepared) => {
      events.push(`reissue:${prepared.tokenHash}:${prepared.expiresAt}`);
      return { error: null };
    },
    async (prepared) => {
      events.push(`deliver:${prepared.flow}:${prepared.redirectTo}`);
      deliveryCalls += 1;
      return { error: null };
    },
    databaseErrorMessage,
  );

  assert.deepEqual(result, { error: null });
  assert.equal(deliveryCalls, 1);
  assert.deepEqual(events, [
    "prepare",
    `reissue:${plan.tokenHash}:${plan.expiresAt}`,
    `deliver:${plan.flow}:${plan.redirectTo}`,
  ]);
});

test("concurrent reissues keep preflight failures isolated from successful rotations", async () => {
  const events = [];
  const [failed, succeeded] = await Promise.all([
    deliverInvitationAfterReissue(
      async () => {
        events.push("fail:prepare");
        return { ok: false, error: "preflight failed" };
      },
      async () => {
        events.push("fail:reissue");
        return { error: null };
      },
      async () => {
        events.push("fail:deliver");
        return { error: null };
      },
      databaseErrorMessage,
    ),
    deliverInvitationAfterReissue(
      async () => {
        await Promise.resolve();
        events.push("ok:prepare");
        return { ok: true, value: plan };
      },
      async () => {
        events.push("ok:reissue");
        return { error: null };
      },
      async () => {
        events.push("ok:deliver");
        return { error: null };
      },
      databaseErrorMessage,
    ),
  ]);

  assert.deepEqual(failed, { error: "preflight failed" });
  assert.deepEqual(succeeded, { error: null });
  assert.equal(events.filter((event) => event === "fail:reissue").length, 0);
  assert.equal(events.filter((event) => event === "fail:deliver").length, 0);
  assert.equal(events.filter((event) => event === "ok:reissue").length, 1);
  assert.equal(events.filter((event) => event === "ok:deliver").length, 1);
});
