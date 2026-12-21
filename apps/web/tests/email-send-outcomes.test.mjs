import assert from "node:assert/strict";
import { test } from "node:test";
import {
  createApplicationEmailSender,
  isValidEmailAddress,
  isValidSenderAddress,
  DELIVERY_DISABLED_REASON,
} from "../lib/email/application-sender.ts";

const baseMessage = {
  to: "member@example.invalid",
  templateId: "membership-approved",
  dedupeKey: "membership-decision:approved:member-1",
};

function configuredProvider(send) {
  return {
    status: "configured",
    provider: { name: "resend", send },
  };
}

function makeSender(overrides = {}) {
  const logs = [];
  const sent = [];
  const send =
    overrides.send ??
    (async (message) => {
      sent.push(message);
      return { ok: true, providerMessageId: "provider-message-1", statusCode: 200 };
    });

  const sender = createApplicationEmailSender({
    isDeliveryPermitted: () => true,
    getProviderConfiguration: () =>
      configuredProvider(async (message) => send(message)),
    getSiteOrigin: () => "https://club.example.org",
    isPublicHttpsOrigin: (url) =>
      url.protocol === "https:" && !url.hostname.includes("localhost"),
    log: (event) => logs.push(event),
    ...overrides,
  });

  return { sender, logs, sent };
}

test("disabled delivery returns an explicit disabled outcome and makes no provider call", async () => {
  let providerCalls = 0;
  const { sender, logs } = makeSender({
    isDeliveryPermitted: () => false,
    getProviderConfiguration: () => {
      providerCalls += 1;
      return { status: "missing", error: "should not be read" };
    },
  });

  const result = await sender(baseMessage);

  assert.deepEqual(result, {
    ok: true,
    outcome: "disabled",
    skipped: true,
    providerMessageId: null,
    reason: DELIVERY_DISABLED_REASON,
  });
  assert.equal(providerCalls, 0);
  assert.deepEqual(logs, [
    {
      templateId: baseMessage.templateId,
      event: "skipped",
      errorCode: "delivery_disabled",
      dedupeKey: baseMessage.dedupeKey,
    },
  ]);
});

test("successful delivery returns a sent outcome with the provider message id", async () => {
  const { sender, logs, sent } = makeSender();

  const result = await sender(baseMessage);

  assert.deepEqual(result, {
    ok: true,
    outcome: "sent",
    providerMessageId: "provider-message-1",
    statusCode: 200,
  });
  assert.equal(sent.length, 1);
  assert.deepEqual(
    logs.map((entry) => entry.event),
    ["attempt", "accepted"],
  );
  assert.equal(logs[1].provider, "resend");
});

test("enabled delivery with missing provider configuration fails instead of reporting success", async () => {
  let providerCalls = 0;
  const { sender, logs } = makeSender({
    getProviderConfiguration: () => ({
      status: "missing",
      error: "Email delivery is enabled, but the email provider is not configured.",
    }),
    send: async () => {
      providerCalls += 1;
      return { ok: true, providerMessageId: "unexpected", statusCode: 200 };
    },
  });

  const result = await sender(baseMessage);

  assert.deepEqual(result, {
    ok: false,
    outcome: "configuration_missing",
    error: "Email delivery is enabled, but the email provider is not configured.",
  });
  assert.equal(providerCalls, 0);
  assert.equal(logs[0].event, "failed");
  assert.equal(logs[0].errorCode, "configuration_missing");
});

test("provider rejection returns a provider_failure outcome with metadata", async () => {
  const { sender, logs } = makeSender({
    send: async () => ({
      ok: false,
      error: "The email provider rejected the message.",
      statusCode: 422,
      errorCode: "validation_error",
    }),
  });

  const result = await sender(baseMessage);

  assert.deepEqual(result, {
    ok: false,
    outcome: "provider_failure",
    error: "The email provider rejected the message.",
    statusCode: 422,
    errorCode: "validation_error",
  });
  assert.deepEqual(
    logs.map((entry) => entry.event),
    ["attempt", "failed"],
  );
  assert.equal(logs[1].statusCode, 422);
  assert.equal(logs[1].errorCode, "validation_error");
});

test("provider network or timeout failure returns provider_failure", async () => {
  const { sender } = makeSender({
    send: async () => ({
      ok: false,
      error: "The email provider could not be reached. Try again later.",
      errorCode: "network",
    }),
  });

  const result = await sender(baseMessage);

  assert.equal(result.ok, false);
  assert.equal(result.outcome, "provider_failure");
  assert.equal(result.errorCode, "network");
});

test("invalid recipient configuration is rejected before provider lookup", async () => {
  let providerConfigurationCalls = 0;
  const { sender, logs } = makeSender({
    getProviderConfiguration: () => {
      providerConfigurationCalls += 1;
      return { status: "missing", error: "should not be read" };
    },
  });

  const result = await sender({ ...baseMessage, to: "not-an-email" });

  assert.deepEqual(result, {
    ok: false,
    outcome: "invalid_configuration",
    error: "A valid recipient address is required.",
  });
  assert.equal(providerConfigurationCalls, 0);
  assert.equal(logs[0].errorCode, "invalid_configuration");
});

test("invalid sender or reply-to configuration returns invalid_configuration", async () => {
  const { sender, logs } = makeSender({
    getProviderConfiguration: () => ({
      status: "invalid",
      error: "EMAIL_FROM_ADDRESS is not a valid sender address.",
    }),
  });

  const result = await sender(baseMessage);

  assert.deepEqual(result, {
    ok: false,
    outcome: "invalid_configuration",
    error: "EMAIL_FROM_ADDRESS is not a valid sender address.",
  });
  assert.equal(logs[0].event, "failed");
  assert.equal(logs[0].errorCode, "invalid_configuration");
});

test("invalid or non-public site origin returns invalid_configuration", async () => {
  const { sender: throwingSender } = makeSender({
    getSiteOrigin: () => {
      throw new Error("missing");
    },
  });
  const throwingResult = await throwingSender(baseMessage);
  assert.equal(throwingResult.ok, false);
  assert.equal(throwingResult.outcome, "invalid_configuration");
  assert.match(throwingResult.error, /public HTTPS site URL/);

  const { sender: localhostSender } = makeSender({
    getSiteOrigin: () => "http://localhost:3000",
  });
  const localhostResult = await localhostSender(baseMessage);
  assert.equal(localhostResult.ok, false);
  assert.equal(localhostResult.outcome, "invalid_configuration");
  assert.match(localhostResult.error, /public HTTPS site URL/);
});

test("delivery events never include recipients, message bodies, keys, or tokens", async () => {
  const { sender, logs } = makeSender({
    send: async () => ({
      ok: false,
      error: "The email provider rejected the message.",
      statusCode: 500,
    }),
  });

  await sender({
    ...baseMessage,
    to: "private.member@example.invalid",
    subject: "Private subject",
    html: "<p>Private body</p>",
    text: "Private body",
  });

  const serialized = JSON.stringify(logs);
  assert.doesNotMatch(serialized, /private\.member@example\.invalid/);
  assert.doesNotMatch(serialized, /Private subject|Private body/);
  assert.doesNotMatch(serialized, /api[_-]?key|password|bearer/i);
  for (const entry of logs) {
    assert.deepEqual(
      Object.keys(entry).filter(
        (key) =>
          ![
            "templateId",
            "event",
            "provider",
            "statusCode",
            "errorCode",
            "messageId",
            "dedupeKey",
          ].includes(key),
      ),
      [],
    );
  }
});

test("sender and recipient validation accepts only safe address forms", () => {
  assert.equal(isValidEmailAddress("member@example.org"), true);
  assert.equal(isValidEmailAddress("not-an-email"), false);
  assert.equal(isValidEmailAddress("Name <member@example.org>"), false);
  assert.equal(isValidEmailAddress("member@example.org\r\nBcc: x@y.z"), false);

  assert.equal(isValidSenderAddress("no-reply@example.org"), true);
  assert.equal(
    isValidSenderAddress("Rotary Club of Rudramati Kathmandu <no-reply@example.org>"),
    true,
  );
  assert.equal(isValidSenderAddress('"Rotary Club" <no-reply@example.org>'), true);
  assert.equal(isValidSenderAddress("not-an-email"), false);
  assert.equal(isValidSenderAddress("Name <not-an-email>"), false);
  assert.equal(isValidSenderAddress("Name <no-reply@example.org>\r\nBcc: x@y.z"), false);
});
