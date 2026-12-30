import assert from "node:assert/strict";
import { existsSync, readFileSync, realpathSync } from "node:fs";
import { registerHooks } from "node:module";
import { fileURLToPath, pathToFileURL } from "node:url";
import { mock, test } from "node:test";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import ts from "typescript";

const webRoot = new URL("../", import.meta.url);
const repoRoot = new URL("../../", webRoot);
const sharedRoot = new URL("../../packages/shared/src/", webRoot);
const web = (path) => new URL(path, webRoot).href;
const nextModule = (name) =>
  pathToFileURL(
    realpathSync(fileURLToPath(web(`node_modules/next/${name}.js`))),
  ).href;

const EMPTY_MODULE = "data:text/javascript,export default {};";

registerHooks({
  resolve(specifier, context, nextResolve) {
    let resolved;
    if (specifier === "server-only") {
      resolved = { url: EMPTY_MODULE, shortCircuit: true };
    } else if (
      specifier === "next/cache" ||
      specifier === "next/headers" ||
      specifier === "next/navigation"
    ) {
      resolved = {
        url: nextModule(specifier.slice("next/".length)),
        shortCircuit: true,
      };
    } else if (specifier.startsWith("@/")) {
      for (const extension of [".ts", ".tsx"]) {
        const url = web(`${specifier.slice(2)}${extension}`);
        if (existsSync(fileURLToPath(url))) {
          resolved = { url, shortCircuit: true };
          break;
        }
      }
      resolved ??= { url: web(`${specifier.slice(2)}.ts`), shortCircuit: true };
    } else if (
      specifier.startsWith(".") &&
      (context.parentURL?.startsWith(sharedRoot.href) ||
        context.parentURL?.startsWith(webRoot.href)) &&
      !/\.[a-z]+$/i.test(specifier)
    ) {
      for (const candidate of [
        `${specifier}.ts`,
        `${specifier}.tsx`,
        `${specifier}/index.ts`,
      ]) {
        const url = new URL(candidate, context.parentURL);
        if (existsSync(fileURLToPath(url))) {
          resolved = { url: url.href, shortCircuit: true };
          break;
        }
      }
    }
    return resolved ?? nextResolve(specifier, context);
  },
  load(url, context, nextLoad) {
    if (url.startsWith("node:")) {
      return { format: "builtin", shortCircuit: true };
    }
    if (context.format === null && url.endsWith(".js")) {
      return {
        format: "commonjs",
        source: readFileSync(fileURLToPath(url), "utf8"),
        shortCircuit: true,
      };
    }
    if (url.endsWith(".json")) {
      return {
        format: "module",
        source: `export default ${readFileSync(fileURLToPath(url), "utf8")};`,
        shortCircuit: true,
      };
    }
    if (url.endsWith(".tsx")) {
      const { outputText } = ts.transpileModule(
        readFileSync(fileURLToPath(url), "utf8"),
        {
          compilerOptions: {
            jsx: ts.JsxEmit.ReactJSX,
            module: ts.ModuleKind.ESNext,
            target: ts.ScriptTarget.ES2022,
          },
          fileName: url,
        },
      );
      return { format: "module", source: outputText, shortCircuit: true };
    }
    return nextLoad(url, context);
  },
});

const USER_ID = "00000000-0000-4000-8000-000000000701";
const USER = {
  id: USER_ID,
  email: "invitee@example.invalid",
  email_confirmed_at: "2026-12-01T00:00:00.000Z",
};
const TOKEN = "invitation-cookie-token";
const TOKEN_HASH = "c".repeat(64);

const state = {};

function resetState() {
  state.cookieToken = TOKEN;
  state.userResult = { data: { user: USER }, error: null };
  state.updateUserError = null;
  state.rpc = {
    validate_membership_invitation: { data: "valid", error: null },
    accept_membership_invitation: { data: null, error: null },
  };
  state.calls = {
    cookieReads: [],
    updateUser: [],
    rpc: [],
    notifications: [],
    redirects: [],
  };
}

resetState();

function fakeSupabaseServer() {
  return {
    auth: {
      getUser: async () => state.userResult,
      updateUser: async (attributes) => {
        state.calls.updateUser.push(attributes);
        return { error: state.updateUserError };
      },
    },
    rpc: async (name, params) => {
      state.calls.rpc.push({ name, params });
      return state.rpc[name] ?? { data: null, error: null };
    },
  };
}

mock.module(nextModule("headers"), {
  namedExports: {
    cookies: async () => ({
      get: (name) => {
        state.calls.cookieReads.push(name);
        return state.cookieToken ? { value: state.cookieToken } : undefined;
      },
      set: () => {},
    }),
  },
});

mock.module(nextModule("navigation"), {
  namedExports: {
    redirect: (path) => {
      state.calls.redirects.push(path);
      throw new Error(`NEXT_REDIRECT:${path}`);
    },
  },
});

mock.module(web("lib/supabase/server.ts"), {
  namedExports: {
    createSupabaseServerClient: async () => fakeSupabaseServer(),
  },
});

mock.module(web("lib/invitation-token.ts"), {
  namedExports: {
    hashInvitationToken: (token) => {
      assert.equal(token, TOKEN);
      return TOKEN_HASH;
    },
  },
});

mock.module(web("lib/email/workflow-notifications.ts"), {
  namedExports: {
    notifyInvitationAccepted: async (input) => {
      state.calls.notifications.push(input);
      return { ok: true };
    },
  },
});

const shared = await import("@rotary/shared");
const { acceptInvitationAction } = await import(web("app/actions/auth.ts"));
const {
  PASSWORD_MESSAGES,
  validateInvitationPasswords,
} = await import(web("lib/password-validation.ts"));
const { PasswordFields } = await import(
  web("components/auth/invitation-form.tsx")
);

function form(entries) {
  const formData = new FormData();
  for (const [key, value] of Object.entries(entries)) {
    formData.set(key, value);
  }
  return formData;
}

function invitationForm(overrides = {}) {
  return form({
    displayName: "Portal Invitee",
    password: "correct horse battery",
    confirmPassword: "correct horse battery",
    ...overrides,
  });
}

function passwordFieldsMarkup(props) {
  return renderToStaticMarkup(
    createElement(PasswordFields, {
      onChangePassword: () => {},
      onChangeConfirmPassword: () => {},
      ...props,
    }),
  );
}

test("validation constants match Supabase Auth config and shared schema", () => {
  const config = readFileSync(new URL("supabase/config.jsonc", repoRoot), "utf8");
  const minLength = Number(config.match(/"minimum_password_length":\s*(\d+)/)?.[1]);
  const requirements = config.match(/"password_requirements":\s*"([^"]*)"/)?.[1];

  assert.equal(shared.MIN_PASSWORD_LENGTH, 12);
  assert.equal(shared.MAX_PASSWORD_LENGTH, 128);
  assert.equal(minLength, shared.MIN_PASSWORD_LENGTH);
  assert.equal(requirements, "", "no extra character-class rules are configured");

  const tooShort = shared.acceptInvitationSchema.safeParse({
    displayName: "Portal Invitee",
    password: "a".repeat(shared.MIN_PASSWORD_LENGTH - 1),
    confirmPassword: "a".repeat(shared.MIN_PASSWORD_LENGTH - 1),
  });
  assert.equal(tooShort.success, false);

  const atMinimum = shared.acceptInvitationSchema.safeParse({
    displayName: "Portal Invitee",
    password: "a".repeat(shared.MIN_PASSWORD_LENGTH),
    confirmPassword: "a".repeat(shared.MIN_PASSWORD_LENGTH),
  });
  assert.equal(atMinimum.success, true);
});

test("client validation rejects a password shorter than the configured minimum", () => {
  const shortPassword = "a".repeat(shared.MIN_PASSWORD_LENGTH - 1);
  const result = validateInvitationPasswords(shortPassword, shortPassword);

  assert.equal(result.valid, false);
  assert.equal(result.meetsRequirements, false);
  assert.equal(result.passwordError, "Use at least 12 characters.");
  assert.equal(result.checklist[0].met, false);
});

test("client validation accepts a password meeting the minimum and the maximum length", () => {
  const password = "a".repeat(shared.MIN_PASSWORD_LENGTH);
  const result = validateInvitationPasswords(password, password);

  assert.equal(result.valid, true);
  assert.equal(result.meetsRequirements, true);
  assert.equal(result.passwordsMatch, true);
  assert.equal(result.passwordError, undefined);
  assert.equal(result.confirmPasswordError, undefined);
  assert.equal(PASSWORD_MESSAGES.meetsRequirements, "Your password meets all requirements.");
  assert.deepEqual(
    result.checklist.map((item) => item.met),
    [true, true],
  );

  const maximum = "b".repeat(shared.MAX_PASSWORD_LENGTH);
  assert.equal(validateInvitationPasswords(maximum, maximum).valid, true);

  const tooLong = "b".repeat(shared.MAX_PASSWORD_LENGTH + 1);
  const longResult = validateInvitationPasswords(tooLong, tooLong);
  assert.equal(longResult.valid, false);
  assert.equal(longResult.passwordError, "Use no more than 128 characters.");
});

test("client validation reports mismatch and updates when either password field changes", () => {
  const password = "correct horse battery";
  assert.equal(validateInvitationPasswords(password, password).valid, true);

  const changedPassword = validateInvitationPasswords(`${password}2`, password);
  assert.equal(changedPassword.valid, false);
  assert.equal(changedPassword.confirmPasswordError, PASSWORD_MESSAGES.mismatch);
  assert.equal(changedPassword.checklist[1].met, false);

  const matchedAgain = validateInvitationPasswords(`${password}2`, `${password}2`);
  assert.equal(matchedAgain.valid, true);
  assert.equal(matchedAgain.confirmPasswordError, undefined);
  assert.equal(matchedAgain.checklist[1].met, true);

  const changedConfirm = validateInvitationPasswords(password, "another password");
  assert.equal(changedConfirm.valid, false);
  assert.equal(changedConfirm.confirmPasswordError, PASSWORD_MESSAGES.mismatch);
});

test("accessible inline feedback distinguishes unmet and satisfied requirements", () => {
  const password = "short";
  const validation = validateInvitationPasswords(password, "different password");
  const errorMarkup = passwordFieldsMarkup({
    password,
    confirmPassword: "different password",
    passwordError: validation.passwordError,
    confirmPasswordError: validation.confirmPasswordError,
    showPasswordSuccess: false,
    showConfirmSuccess: false,
    checklist: validation.checklist,
  });

  assert.match(errorMarkup, /id="password"[^>]*aria-invalid="true"/);
  assert.match(errorMarkup, /id="password"[^>]*aria-describedby="password-error password-checklist"/);
  assert.match(errorMarkup, /id="confirm-password"[^>]*aria-invalid="true"/);
  assert.match(errorMarkup, /id="confirm-password"[^>]*aria-describedby="confirm-password-error"/);
  assert.match(errorMarkup, /id="password-error"[^>]*role="alert"[^>]*>Use at least 12 characters\.</);
  assert.match(
    errorMarkup,
    /id="confirm-password-error"[^>]*role="alert"[^>]*>Passwords do not match\. Please enter the same password in both fields\.</,
  );
  assert.match(errorMarkup, /aria-label="Password requirements"/);
  assert.match(errorMarkup, /Not met: <\/span>At least 12 characters/);
  assert.match(errorMarkup, /Not met: <\/span>Passwords match/);
  assert.match(errorMarkup, /minLength="12"/);

  const valid = validateInvitationPasswords("correct horse battery", "correct horse battery");
  const successMarkup = passwordFieldsMarkup({
    password: "correct horse battery",
    confirmPassword: "correct horse battery",
    showPasswordSuccess: true,
    showConfirmSuccess: true,
    checklist: valid.checklist,
  });

  assert.match(successMarkup, /id="password"[^>]*aria-invalid="false"/);
  assert.match(successMarkup, /id="confirm-password"[^>]*aria-invalid="false"/);
  assert.match(
    successMarkup,
    /id="password-error"[^>]*role="status"[^>]*>Your password meets all requirements\.</,
  );
  assert.match(
    successMarkup,
    /id="confirm-password-error"[^>]*role="status"[^>]*>Passwords match\.</,
  );
  assert.match(successMarkup, /Met: <\/span>At least 12 characters/);
  assert.match(successMarkup, /Met: <\/span>Passwords match/);

  const serverFailureMarkup = passwordFieldsMarkup({
    password: "correct horse battery",
    confirmPassword: "correct horse battery",
    passwordError: "We couldn't save your password. Please try again.",
    showPasswordSuccess: false,
    showConfirmSuccess: false,
    checklist: valid.checklist,
  });
  assert.match(
    serverFailureMarkup,
    /id="password-error"[^>]*role="alert"[^>]*>We couldn&#x27;t save your password\. Please try again\.</,
  );
});

test("server action returns field-level errors for short password and mismatch", async () => {
  resetState();
  const shortPassword = "a".repeat(shared.MIN_PASSWORD_LENGTH - 1);
  const tooShort = await acceptInvitationAction(
    {},
    invitationForm({ password: shortPassword, confirmPassword: shortPassword }),
  );
  assert.deepEqual(tooShort, {
    fieldErrors: {
      password: "Use at least 12 characters.",
      confirmPassword: "Use at least 12 characters.",
    },
  });
  assert.deepEqual(state.calls.cookieReads, []);
  assert.deepEqual(state.calls.updateUser, []);

  resetState();
  const mismatch = await acceptInvitationAction(
    {},
    invitationForm({ confirmPassword: "different password value" }),
  );
  assert.deepEqual(mismatch, {
    fieldErrors: {
      confirmPassword:
        "Passwords do not match. Please enter the same password in both fields.",
    },
  });
  assert.deepEqual(state.calls.updateUser, []);
});

test("server action accepts the configured minimum password length", async () => {
  resetState();
  const password = "a".repeat(shared.MIN_PASSWORD_LENGTH);

  await assert.rejects(
    () =>
      acceptInvitationAction(
        {},
        invitationForm({ password, confirmPassword: password }),
      ),
    /NEXT_REDIRECT:\/pending-approval/,
  );
  assert.deepEqual(state.calls.updateUser, [{ password }]);
});

test("server action maps password save failures to actionable messages without leaking the password", async () => {
  const password = "correct horse battery";

  resetState();
  state.updateUserError = { message: "weak password", code: "weak_password" };
  const weak = await acceptInvitationAction({}, invitationForm({ password, confirmPassword: password }));
  assert.deepEqual(weak, {
    fieldErrors: {
      password:
        "That password was rejected. Choose a different password that meets the requirements.",
    },
  });
  assert.deepEqual(state.calls.rpc.map((call) => call.name), [
    "validate_membership_invitation",
  ]);
  assert.deepEqual(state.calls.notifications, []);
  assert.equal(JSON.stringify(weak).includes(password), false);

  resetState();
  state.updateUserError = { message: "secret provider detail", code: "unexpected_failure" };
  const other = await acceptInvitationAction({}, invitationForm({ password, confirmPassword: password }));
  assert.deepEqual(other, {
    fieldErrors: {
      password: "We couldn't save your password. Please try again.",
    },
  });
  assert.deepEqual(state.calls.rpc.map((call) => call.name), [
    "validate_membership_invitation",
  ]);
  assert.deepEqual(state.calls.notifications, []);
  assert.equal(JSON.stringify(other).includes("secret provider detail"), false);
  assert.equal(JSON.stringify(other).includes(password), false);
});
