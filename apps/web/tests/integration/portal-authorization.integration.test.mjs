import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { createHmac, randomUUID } from "node:crypto";
import { fileURLToPath } from "node:url";
import { after, before, test } from "node:test";

const repositoryRoot =
  process.env.SUPABASE_WORKDIR ??
  fileURLToPath(new URL("../../../../", import.meta.url));

function runSupabase(args) {
  return new Promise((resolve, reject) => {
    const child = spawn("pnpm", ["exec", "supabase", ...args], {
      cwd: repositoryRoot,
    });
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

function runSql(sql) {
  return runSupabase(["db", "query", "--workdir", repositoryRoot, sql]);
}

function parseEnvOutput(output) {
  const env = {};
  for (const line of output.split(/\r?\n/)) {
    const match = /^([A-Z0-9_]+)=(.*)$/.exec(line.trim());
    if (!match) continue;
    let value = match[2];
    if (value.startsWith('"') && value.endsWith('"')) {
      value = value.slice(1, -1);
    }
    env[match[1]] = value;
  }
  return env;
}

let localEnv;
let restUrl;
let anonKey;
let serviceRoleKey;
let jwtSecret;
let fixture = null;

function signJwt(payload) {
  const header = Buffer.from(
    JSON.stringify({ alg: "HS256", typ: "JWT" }),
  ).toString("base64url");
  const body = Buffer.from(JSON.stringify(payload)).toString("base64url");
  const signature = createHmac("sha256", jwtSecret)
    .update(`${header}.${body}`)
    .digest("base64url");
  return `${header}.${body}.${signature}`;
}

function userJwt(userId) {
  const now = Math.floor(Date.now() / 1000);
  return signJwt({
    iss: "supabase-demo",
    sub: userId,
    role: "authenticated",
    aud: "authenticated",
    iat: now,
    exp: now + 3600,
  });
}

async function rest(path, options = {}) {
  const {
    method = "GET",
    token,
    apiKey = anonKey,
    body,
    prefer,
  } = options;
  const headers = {
    apikey: apiKey,
    Authorization: `Bearer ${token ?? apiKey}`,
    "Content-Type": "application/json",
  };
  if (prefer) {
    headers.Prefer = prefer;
  }
  const response = await fetch(`${restUrl}${path}`, {
    method,
    headers,
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const text = await response.text();
  let json = null;
  if (text.length > 0) {
    try {
      json = JSON.parse(text);
    } catch {
      json = null;
    }
  }
  return { status: response.status, json, text };
}

function serviceRest(path, options = {}) {
  return rest(path, {
    ...options,
    token: serviceRoleKey,
    apiKey: serviceRoleKey,
  });
}

function memberRest(path, options = {}) {
  return rest(path, {
    ...options,
    token: userJwt(fixture.memberId),
  });
}

function clubAdminRest(path, options = {}) {
  return rest(path, {
    ...options,
    token: userJwt(fixture.clubAdminId),
  });
}

function adminRest(path, options = {}) {
  return rest(path, {
    ...options,
    token: userJwt(fixture.adminId),
  });
}

function isServerDenial(response) {
  return (
    response.status >= 400 ||
    (Array.isArray(response.json) && response.json.length === 0)
  );
}

async function fetchClub(clubId) {
  const response = await serviceRest(
    `/clubs?id=eq.${clubId}&select=id,parent_club_id,created_by,status`,
  );
  assert.equal(response.status, 200);
  return response.json?.[0] ?? null;
}

async function fetchMembership(clubId, userId) {
  const response = await serviceRest(
    `/club_memberships?club_id=eq.${clubId}&user_id=eq.${userId}&select=id,role,status`,
  );
  assert.equal(response.status, 200);
  return response.json?.[0] ?? null;
}

async function fetchProfile(userId) {
  const response = await serviceRest(
    `/member_profiles?id=eq.${userId}&select=id,role,status,display_name`,
  );
  assert.equal(response.status, 200);
  return response.json?.[0] ?? null;
}

async function fetchProject(projectId) {
  const response = await serviceRest(
    `/projects?id=eq.${projectId}&select=id,title,club_id`,
  );
  assert.equal(response.status, 200);
  return response.json?.[0] ?? null;
}

before(async () => {
  localEnv = parseEnvOutput(await runSupabase(["status", "-o", "env"]));
  restUrl = localEnv.REST_URL ?? `${localEnv.API_URL}/rest/v1`;
  restUrl = restUrl.replace(/\/$/, "");
  anonKey = localEnv.ANON_KEY;
  serviceRoleKey = localEnv.SERVICE_ROLE_KEY;
  jwtSecret = localEnv.JWT_SECRET;
  if (!restUrl || !anonKey || !serviceRoleKey || !jwtSecret) {
    throw new Error("Local Supabase REST/JWT environment is unavailable.");
  }

  const tag = randomUUID();
  fixture = {
    tag,
    memberId: randomUUID(),
    clubAdminId: randomUUID(),
    adminId: randomUUID(),
    targetUserId: randomUUID(),
    parentClubId: randomUUID(),
    childClubId: randomUUID(),
    otherClubId: randomUUID(),
    projectId: randomUUID(),
    slugPrefix: `portal-rest-${tag}`,
  };

  await runSql(`DO $setup$
BEGIN
  INSERT INTO auth.users (id, email, email_confirmed_at, raw_user_meta_data)
  VALUES
    ('${fixture.memberId}', '${fixture.slugPrefix}-member@example.invalid', now(), '{}'::jsonb),
    ('${fixture.clubAdminId}', '${fixture.slugPrefix}-club-admin@example.invalid', now(), '{}'::jsonb),
    ('${fixture.adminId}', '${fixture.slugPrefix}-admin@example.invalid', now(), '{}'::jsonb),
    ('${fixture.targetUserId}', '${fixture.slugPrefix}-target@example.invalid', now(), '{}'::jsonb);

  INSERT INTO public.member_profiles (id, email, display_name, role, status, approved_at)
  VALUES
    ('${fixture.memberId}', '${fixture.slugPrefix}-member@example.invalid', 'Portal REST Member', 'member', 'active', now()),
    ('${fixture.clubAdminId}', '${fixture.slugPrefix}-club-admin@example.invalid', 'Portal REST Club Admin', 'member', 'active', now()),
    ('${fixture.adminId}', '${fixture.slugPrefix}-admin@example.invalid', 'Portal REST Main Admin', 'admin', 'active', now()),
    ('${fixture.targetUserId}', '${fixture.slugPrefix}-target@example.invalid', 'Portal REST Target', 'member', 'active', now());

  INSERT INTO public.clubs (id, name, slug, description, parent_club_id, status, created_by)
  VALUES
    ('${fixture.parentClubId}', 'Portal REST Parent', '${fixture.slugPrefix}-parent', '', null, 'active', '${fixture.adminId}'),
    ('${fixture.childClubId}', 'Portal REST Child', '${fixture.slugPrefix}-child', '', '${fixture.parentClubId}', 'active', '${fixture.adminId}'),
    ('${fixture.otherClubId}', 'Portal REST Other', '${fixture.slugPrefix}-other', '', '${fixture.parentClubId}', 'active', '${fixture.adminId}');

  INSERT INTO public.club_memberships (club_id, user_id, role, status)
  VALUES
    ('${fixture.childClubId}', '${fixture.clubAdminId}', 'admin', 'active'),
    ('${fixture.childClubId}', '${fixture.memberId}', 'member', 'active'),
    ('${fixture.otherClubId}', '${fixture.memberId}', 'member', 'active');

  INSERT INTO public.projects (id, slug, title, summary, body, status, visibility, club_id, created_by)
  VALUES (
    '${fixture.projectId}',
    '${fixture.slugPrefix}-seeded-project',
    'Portal REST Seeded Project',
    'Seeded project for direct REST authorization checks.',
    '',
    'draft',
    'public',
    '${fixture.otherClubId}',
    '${fixture.adminId}'
  );
END
$setup$;`);
});

after(async () => {
  if (!fixture) return;
  const ids = `'${fixture.memberId}',
    '${fixture.clubAdminId}',
    '${fixture.adminId}',
    '${fixture.targetUserId}'`;
  await runSql(`DO $cleanup$
BEGIN
  DELETE FROM public.projects
  WHERE id = '${fixture.projectId}'
     OR club_id IN (
       SELECT id FROM public.clubs WHERE slug LIKE '${fixture.slugPrefix}%'
     );

  DELETE FROM public.club_memberships
  WHERE club_id IN (
      SELECT id FROM public.clubs WHERE slug LIKE '${fixture.slugPrefix}%'
    )
    OR user_id IN (${ids});

  DELETE FROM public.clubs
  WHERE slug LIKE '${fixture.slugPrefix}%'
    AND parent_club_id IS NOT NULL;

  DELETE FROM public.clubs
  WHERE slug LIKE '${fixture.slugPrefix}%';

  DELETE FROM public.member_profiles WHERE id IN (${ids});
  DELETE FROM auth.users WHERE id IN (${ids});
END
$cleanup$;`);
});

test("anonymous and non-admin direct RPC calls cannot create clubs or grant memberships", async () => {
  const anonymousClubSlug = `${fixture.slugPrefix}-anon-club`;
  const anonymousClub = await rest("/rpc/create_club", {
    method: "POST",
    body: {
      p_name: "Anonymous REST Club",
      p_slug: anonymousClubSlug,
      p_description: "",
      p_website: null,
      p_email: null,
      p_parent_club_id: null,
    },
  });
  assert.ok(
    anonymousClub.status >= 400,
    `expected anonymous RPC denial, received ${anonymousClub.status}: ${anonymousClub.text}`,
  );

  const memberClubSlug = `${fixture.slugPrefix}-member-club`;
  const memberClub = await memberRest("/rpc/create_club", {
    method: "POST",
    body: {
      p_name: "Member REST Club",
      p_slug: memberClubSlug,
      p_description: "",
      p_website: null,
      p_email: null,
      p_parent_club_id: null,
    },
  });
  assert.equal(memberClub.status, 403, memberClub.text);
  assert.match(memberClub.text, /not_authorized/);
  const createdClubs = await serviceRest(
    `/clubs?or=(slug.eq.${anonymousClubSlug},slug.eq.${memberClubSlug})&select=id,slug`,
  );
  assert.deepEqual(createdClubs.json, []);

  const selfPromotion = await memberRest("/rpc/create_club_membership", {
    method: "POST",
    body: {
      p_club_id: fixture.childClubId,
      p_user_id: fixture.memberId,
      p_role: "admin",
      p_status: "active",
    },
  });
  assert.equal(selfPromotion.status, 403, selfPromotion.text);
  assert.match(selfPromotion.text, /not_authorized/);
  const membership = await fetchMembership(
    fixture.childClubId,
    fixture.memberId,
  );
  assert.equal(membership.role, "member");

  const directApproval = await memberRest("/rpc/decide_membership", {
    method: "POST",
    body: {
      p_member_id: fixture.targetUserId,
      p_decision: "rejected",
      p_reason: null,
    },
  });
  assert.equal(directApproval.status, 403, directApproval.text);
  assert.match(directApproval.text, /not_authorized/);
  const targetProfile = await fetchProfile(fixture.targetUserId);
  assert.equal(targetProfile.status, "active");
});

test("regular admins cannot use direct RPCs reserved for Super Admin", async () => {
  const grant = await adminRest("/rpc/grant_admin_role", {
    method: "POST",
    body: { p_member_id: fixture.memberId },
  });
  assert.equal(grant.status, 403, grant.text);
  assert.match(grant.text, /not_authorized/);

  const transfer = await adminRest("/rpc/transfer_super_admin", {
    method: "POST",
    body: { p_new_super_admin_id: fixture.memberId },
  });
  assert.equal(transfer.status, 403, transfer.text);
  assert.match(transfer.text, /not_authorized/);

  const memberProfile = await fetchProfile(fixture.memberId);
  assert.equal(memberProfile.role, "member");
});

test("direct REST writes cannot elevate profile roles or club memberships", async () => {
  const profilePatch = await memberRest(
    `/member_profiles?id=eq.${fixture.memberId}`,
    {
      method: "PATCH",
      body: { role: "super_admin" },
      prefer: "return=representation",
    },
  );
  assert.ok(
    profilePatch.status >= 400,
    `expected profile role update to be denied, received ${profilePatch.status}: ${profilePatch.text}`,
  );
  const profile = await fetchProfile(fixture.memberId);
  assert.equal(profile.role, "member");

  const membership = await fetchMembership(
    fixture.otherClubId,
    fixture.memberId,
  );
  const membershipPatch = await memberRest(
    `/club_memberships?id=eq.${membership.id}`,
    {
      method: "PATCH",
      body: { role: "admin" },
      prefer: "return=representation",
    },
  );
  assert.ok(
    isServerDenial(membershipPatch),
    `expected membership update denial, received ${membershipPatch.status}: ${membershipPatch.text}`,
  );
  const persistedMembership = await fetchMembership(
    fixture.otherClubId,
    fixture.memberId,
  );
  assert.equal(persistedMembership.role, "member");
});

test("direct REST member reads expose only own profile and least-privilege directory fields", async () => {
  const profiles = await memberRest(
    "/member_profiles?select=id,email,role,status",
  );
  assert.equal(profiles.status, 200, profiles.text);
  assert.equal(profiles.json.length, 1);
  assert.equal(profiles.json[0].id, fixture.memberId);

  const directory = await memberRest("/rpc/list_member_directory", {
    method: "POST",
    body: {},
  });
  assert.equal(directory.status, 200, directory.text);
  assert.ok(Array.isArray(directory.json));
  assert.ok(
    directory.json.some(
      (row) => row.display_name === "Portal REST Main Admin",
    ),
  );
  for (const row of directory.json) {
    assert.deepEqual(Object.keys(row).sort(), [
      "approved_at",
      "display_name",
      "role",
    ]);
  }
});

test("child club admin cannot create, update or delete another club's content via REST", async () => {
  const deniedProjectSlug = `${fixture.slugPrefix}-forged-project`;
  const create = await clubAdminRest("/projects", {
    method: "POST",
    body: {
      slug: deniedProjectSlug,
      title: "Forged Cross-Club Project",
      summary: "Attempted write into another club.",
      body: "",
      club_id: fixture.otherClubId,
    },
  });
  assert.equal(create.status, 403, create.text);
  const forged = await serviceRest(
    `/projects?slug=eq.${deniedProjectSlug}&select=id`,
  );
  assert.deepEqual(forged.json, []);

  const update = await clubAdminRest(
    `/projects?id=eq.${fixture.projectId}`,
    {
      method: "PATCH",
      body: { title: "Cross-Club Hijack" },
      prefer: "return=representation",
    },
  );
  assert.ok(
    isServerDenial(update),
    `expected cross-club update denial, received ${update.status}: ${update.text}`,
  );

  const deletion = await clubAdminRest(
    `/projects?id=eq.${fixture.projectId}`,
    {
      method: "DELETE",
      prefer: "return=representation",
    },
  );
  assert.ok(
    isServerDenial(deletion),
    `expected cross-club delete denial, received ${deletion.status}: ${deletion.text}`,
  );

  const project = await fetchProject(fixture.projectId);
  assert.equal(project.title, "Portal REST Seeded Project");
});

test("child club admin direct REST update cannot change protected club fields", async () => {
  const response = await clubAdminRest(
    `/clubs?id=eq.${fixture.childClubId}`,
    {
      method: "PATCH",
      body: {
        parent_club_id: null,
        created_by: fixture.memberId,
      },
      prefer: "return=representation",
    },
  );

  const persisted = await fetchClub(fixture.childClubId);
  assert.equal(
    response.status,
    403,
    `protected club fields were writable over REST: ${response.text}`,
  );
  assert.deepEqual(
    {
      parent_club_id: persisted.parent_club_id,
      created_by: persisted.created_by,
    },
    {
      parent_club_id: fixture.parentClubId,
      created_by: fixture.adminId,
    },
  );
});

test("child club admin direct REST membership update cannot promote a member to club admin", async () => {
  const membership = await fetchMembership(
    fixture.childClubId,
    fixture.memberId,
  );
  const response = await clubAdminRest(
    `/club_memberships?id=eq.${membership.id}`,
    {
      method: "PATCH",
      body: { role: "admin" },
      prefer: "return=representation",
    },
  );
  assert.ok(
    response.status >= 400,
    `club admin promotion was accepted over REST: ${response.text}`,
  );
  const persisted = await fetchMembership(
    fixture.childClubId,
    fixture.memberId,
  );
  assert.equal(persisted.role, "member");
});

test("child club admin direct RPC cannot grant the club admin role", async () => {
  const response = await clubAdminRest("/rpc/create_club_membership", {
    method: "POST",
    body: {
      p_club_id: fixture.childClubId,
      p_user_id: fixture.targetUserId,
      p_role: "admin",
      p_status: "active",
    },
  });
  assert.ok(
    response.status >= 400,
    `club admin role grant was accepted over RPC: ${response.text}`,
  );
  const persisted = await fetchMembership(
    fixture.childClubId,
    fixture.targetUserId,
  );
  assert.notEqual(persisted?.role, "admin");
});
