import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { registerHooks } from "node:module";
import { fileURLToPath } from "node:url";
import { test } from "node:test";

const webRoot = new URL("../", import.meta.url);
const EMPTY_MODULE = "data:text/javascript,export default {};";

registerHooks({
  resolve(specifier, context, nextResolve) {
    if (specifier === "server-only") {
      return { url: EMPTY_MODULE, shortCircuit: true };
    }
    if (
      specifier.startsWith(".") &&
      context.parentURL?.startsWith(webRoot.href) &&
      !/\.[a-z]+$/i.test(specifier)
    ) {
      for (const candidate of [`${specifier}.ts`, `${specifier}/index.ts`]) {
        const url = new URL(candidate, context.parentURL);
        if (existsSync(fileURLToPath(url))) {
          return { url: url.href, shortCircuit: true };
        }
      }
    }
    return nextResolve(specifier, context);
  },
});

const { inspectResendConfiguration } = await import(
  "../lib/email/providers/resend.ts"
);

const ENV_KEYS = [
  "RESEND_API_KEY",
  "EMAIL_FROM_ADDRESS",
  "EMAIL_REPLY_TO_ADDRESS",
];

async function withEnv(values, callback) {
  const saved = Object.fromEntries(
    ENV_KEYS.map((key) => [
      key,
      { present: key in process.env, value: process.env[key] },
    ]),
  );

  for (const key of ENV_KEYS) {
    if (key in values) {
      process.env[key] = values[key];
    } else {
      delete process.env[key];
    }
  }

  try {
    return await callback();
  } finally {
    for (const key of ENV_KEYS) {
      const entry = saved[key];
      if (entry.present) {
        process.env[key] = entry.value;
      } else {
        delete process.env[key];
      }
    }
  }
}

const message = {
  to: "invitee@example.invalid",
  templateId: "membership-approved",
  dedupeKey: "membership-decision:approved:member-1",
  subject: "Your membership has been approved",
  preheader: "Your member access is now active.",
  html: "<p>Approved</p>",
  text: "Approved",
};

const validEnv = {
  RESEND_API_KEY: "re_test_placeholder",
  EMAIL_FROM_ADDRESS:
    "Rotary Club of Rudramati Kathmandu <no-reply@example.org>",
  EMAIL_REPLY_TO_ADDRESS: "rotary.rudramati@gmail.com",
};

test("Resend request is constructed with sender, recipient, content and idempotency key", async () => {
  const requests = [];
  const originalFetch = globalThis.fetch;
  globalThis.fetch = async (url, init) => {
    requests.push({ url, init });
    return {
      ok: true,
      status: 200,
      async json() {
        return { id: "email_123" };
      },
    };
  };

  try {
    await withEnv(validEnv, async () => {
      const configuration = inspectResendConfiguration();
      assert.equal(configuration.status, "configured");
      assert.equal(configuration.provider.name, "resend");

      const result = await configuration.provider.send(message);
      assert.deepEqual(result, {
        ok: true,
        providerMessageId: "email_123",
        statusCode: 200,
      });
    });
  } finally {
    globalThis.fetch = originalFetch;
  }

  assert.equal(requests.length, 1);
  const [{ url, init }] = requests;
  assert.equal(url, "https://api.resend.com/emails");
  assert.equal(init.method, "POST");
  assert.equal(init.headers["Content-Type"], "application/json");
  assert.equal(init.headers.Authorization, "Bearer re_test_placeholder");
  assert.equal(
    init.headers["Idempotency-Key"],
    "membership-decision:approved:member-1",
  );

  const body = JSON.parse(init.body);
  assert.equal(
    body.from,
    "Rotary Club of Rudramati Kathmandu <no-reply@example.org>",
  );
  assert.deepEqual(body.to, ["invitee@example.invalid"]);
  assert.equal(body.subject, "Your membership has been approved");
  assert.equal(body.html, "<p>Approved</p>");
  assert.equal(body.text, "Approved");
  assert.equal(body.reply_to, "rotary.rudramati@gmail.com");
});

test("provider rejection returns a safe failure with status and error code", async () => {
  const originalFetch = globalThis.fetch;
  globalThis.fetch = async () => ({
    ok: false,
    status: 422,
    async json() {
      return { name: "validation_error", message: "provider secret detail" };
    },
  });

  try {
    await withEnv(validEnv, async () => {
      const configuration = inspectResendConfiguration();
      assert.equal(configuration.status, "configured");

      const result = await configuration.provider.send(message);
      assert.equal(result.ok, false);
      assert.equal(result.statusCode, 422);
      assert.equal(result.errorCode, "validation_error");
      assert.match(result.error, /rejected the message/i);
      assert.equal(JSON.stringify(result).includes("provider secret detail"), false);
    });
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test("missing configuration and invalid sender are reported without network calls", async () => {
  const originalFetch = globalThis.fetch;
  let fetchCalls = 0;
  globalThis.fetch = async () => {
    fetchCalls += 1;
    throw new Error("network must not be called");
  };

  try {
    await withEnv({ ...validEnv, RESEND_API_KEY: "" }, () => {
      const missing = inspectResendConfiguration();
      assert.equal(missing.status, "missing");
    });

    await withEnv({ ...validEnv, EMAIL_FROM_ADDRESS: "not-an-email" }, () => {
      const invalid = inspectResendConfiguration();
      assert.equal(invalid.status, "invalid");
      assert.match(invalid.error, /not a valid sender address/);
    });
  } finally {
    globalThis.fetch = originalFetch;
  }

  assert.equal(fetchCalls, 0);
});

test("network failure is reported as a provider failure", async () => {
  const originalFetch = globalThis.fetch;
  globalThis.fetch = async () => {
    throw new Error("network down");
  };

  try {
    await withEnv(validEnv, async () => {
      const configuration = inspectResendConfiguration();
      assert.equal(configuration.status, "configured");

      const result = await configuration.provider.send(message);
      assert.equal(result.ok, false);
      assert.equal(result.errorCode, "network");
      assert.match(result.error, /could not be reached/i);
    });
  } finally {
    globalThis.fetch = originalFetch;
  }
});
