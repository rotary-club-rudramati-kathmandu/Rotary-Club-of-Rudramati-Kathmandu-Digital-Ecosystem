import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { createHash, randomUUID } from "node:crypto";
import { fileURLToPath } from "node:url";
import { test } from "node:test";

const repositoryRoot =
  process.env.SUPABASE_WORKDIR ??
  fileURLToPath(new URL("../../../../", import.meta.url));

function runSql(sql) {
  return new Promise((resolve, reject) => {
    const child = spawn(
      "pnpm",
      [
        "exec",
        "supabase",
        "db",
        "query",
        "--workdir",
        repositoryRoot,
        sql,
      ],
      { cwd: repositoryRoot },
    );
    let stdout = "";
    let stderr = "";

    child.stdout.setEncoding("utf8");
    child.stderr.setEncoding("utf8");
    child.stdout.on("data", (chunk) => {
      stdout += chunk;
    });
    child.stderr.on("data", (chunk) => {
      stderr += chunk;
    });
    child.on("error", reject);
    child.on("close", (code) => {
      if (code === 0) {
        resolve(stdout);
      } else {
        reject(new Error(`${stderr}\n${stdout}`));
      }
    });
  });
}

function tokenHash() {
  return createHash("sha256").update(randomUUID()).digest("hex");
}

function reissueSql(adminId, invitationEmail, hash, holdLock = false) {
  return `DO $test$
BEGIN
  PERFORM set_config('request.jwt.claim.sub', '${adminId}', true);
  PERFORM set_config('request.jwt.claim.role', 'authenticated', true);
  PERFORM public.reissue_membership_invitation(
    (
      SELECT id
      FROM public.membership_invitations
      WHERE email = '${invitationEmail}'
    ),
    '${hash}',
    clock_timestamp() + interval '7 days'
  );
  ${holdLock ? "PERFORM pg_sleep(2);" : ""}
END
$test$;`;
}

function assertTokenHashSql(invitationEmail, expectedHash) {
  return `DO $test$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM public.membership_invitations
    WHERE email = '${invitationEmail}'
      AND token_hash = '${expectedHash}'
  ) THEN
    RAISE EXCEPTION 'the latest invitation token hash changed unexpectedly';
  END IF;
END
$test$;`;
}

test("concurrent reissues serialize, reject immediate retries, and allow reissue after cooldown", async () => {
  const adminId = randomUUID();
  const invitationEmail = `reissue-cooldown-${randomUUID()}@example.invalid`;
  const initialHash = tokenHash();
  const concurrentHashA = tokenHash();
  const concurrentHashB = tokenHash();
  const rejectedHash = tokenHash();
  const afterCooldownHash = tokenHash();
  let fixtureCreated = true;

  const setupSql = `DO $test$
DECLARE
  v_invitation_id uuid;
BEGIN
  INSERT INTO auth.users (
    id,
    email,
    email_confirmed_at,
    raw_user_meta_data
  )
  VALUES (
    '${adminId}',
    'reissue-admin-${adminId}@example.invalid',
    now(),
    '{}'::jsonb
  );

  INSERT INTO public.member_profiles (
    id,
    email,
    display_name,
    role,
    status
  )
  VALUES (
    '${adminId}',
    'reissue-admin-${adminId}@example.invalid',
    'Reissue Cooldown Test Admin',
    'admin',
    'active'
  );

  PERFORM set_config('request.jwt.claim.sub', '${adminId}', true);
  PERFORM set_config('request.jwt.claim.role', 'authenticated', true);
  v_invitation_id := public.create_membership_invitation(
    '${invitationEmail}',
    '${initialHash}',
    clock_timestamp() + interval '7 days'
  );

  PERFORM set_config('request.jwt.claim.role', 'service_role', true);
  PERFORM public.set_invitation_delivery_status(v_invitation_id, true);
END
$test$;`;

  const cleanupSql = `DO $cleanup$
DECLARE
  v_invitation_id uuid;
BEGIN
  SELECT id
  INTO v_invitation_id
  FROM public.membership_invitations
  WHERE email = '${invitationEmail}';

  IF v_invitation_id IS NOT NULL THEN
    DELETE FROM public.membership_audit_events
    WHERE invitation_id = v_invitation_id;
    DELETE FROM public.membership_invitations
    WHERE id = v_invitation_id;
  END IF;

  DELETE FROM public.member_profiles WHERE id = '${adminId}';
  DELETE FROM auth.users WHERE id = '${adminId}';
END
$cleanup$;`;

  try {
    await runSql(setupSql);

    const first = runSql(
      reissueSql(adminId, invitationEmail, concurrentHashA, true),
    );
    await new Promise((resolve) => setTimeout(resolve, 150));
    const second = runSql(
      reissueSql(adminId, invitationEmail, concurrentHashB),
    );
    const outcomes = await Promise.allSettled([first, second]);
    const successes = outcomes.filter((outcome) => outcome.status === "fulfilled");
    const failures = outcomes.filter((outcome) => outcome.status === "rejected");

    assert.equal(successes.length, 1, "exactly one concurrent reissue must succeed");
    assert.equal(failures.length, 1, "the other concurrent reissue must be rejected");
    assert.match(
      failures[0].reason.message,
      /invitation_reissue_cooldown/,
    );

    const winningHash =
      outcomes[0].status === "fulfilled" ? concurrentHashA : concurrentHashB;
    await runSql(assertTokenHashSql(invitationEmail, winningHash));

    await assert.rejects(
      runSql(reissueSql(adminId, invitationEmail, rejectedHash)),
      /invitation_reissue_cooldown/,
    );
    await runSql(assertTokenHashSql(invitationEmail, winningHash));

    await runSql(`DO $test$
BEGIN
  UPDATE public.membership_audit_events
  SET created_at = clock_timestamp() - interval '5 minutes 1 second'
  WHERE invitation_id = (
    SELECT id
    FROM public.membership_invitations
    WHERE email = '${invitationEmail}'
  )
    AND action = 'invitation_reissued';

  IF NOT FOUND THEN
    RAISE EXCEPTION 'the test reissue audit event was not found';
  END IF;
END
$test$;`);

    await runSql(
      reissueSql(adminId, invitationEmail, afterCooldownHash),
    );
    await runSql(assertTokenHashSql(invitationEmail, afterCooldownHash));
  } finally {
    if (fixtureCreated) {
      await runSql(cleanupSql);
    }
  }
});
