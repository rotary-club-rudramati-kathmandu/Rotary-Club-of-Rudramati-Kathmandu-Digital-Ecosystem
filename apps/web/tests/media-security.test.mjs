import assert from "node:assert/strict";
import { existsSync, readFileSync, realpathSync } from "node:fs";
import { registerHooks } from "node:module";
import { fileURLToPath, pathToFileURL } from "node:url";
import { mock, test } from "node:test";

const webRoot = new URL("../", import.meta.url);
const sharedRoot = new URL("../../packages/shared/src/", webRoot);
const web = (path) => new URL(path, webRoot).href;
const nextModule = (name) =>
  pathToFileURL(
    realpathSync(fileURLToPath(web(`node_modules/next/${name}.js`))),
  ).href;

const EMPTY_MODULE = "data:text/javascript,export default {};";

registerHooks({
  resolve(specifier, context, nextResolve) {
    if (specifier === "server-only") {
      return { url: EMPTY_MODULE, shortCircuit: true };
    }
    if (
      specifier === "next/cache" ||
      specifier === "next/headers" ||
      specifier === "next/navigation" ||
      specifier === "next/server"
    ) {
      return {
        url: nextModule(specifier.slice("next/".length)),
        shortCircuit: true,
      };
    }
    if (specifier.startsWith("@/")) {
      return { url: web(`${specifier.slice(2)}.ts`), shortCircuit: true };
    }
    if (
      specifier.startsWith(".") &&
      (context.parentURL?.startsWith(sharedRoot.href) ||
        context.parentURL?.startsWith(webRoot.href)) &&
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
  load(url, context, nextLoad) {
    if (url.endsWith(".json")) {
      return {
        format: "module",
        source: `export default ${readFileSync(fileURLToPath(url), "utf8")};`,
        shortCircuit: true,
      };
    }
    return nextLoad(url, context);
  },
});

const CLUB_A = "00000000-0000-4000-8000-000000000851";
const CLUB_B = "00000000-0000-4000-8000-000000000852";
const SAFE_CLUB_PATH = `clubs/${CLUB_A}/photo.png`;
const SAFE_UPLOAD_PATH = "uploads/photo.png";

const state = {};
function resetState() {
  state.calls = [];
  state.result = {
    data: {
      signedUrl:
        "http://127.0.0.1:54321/storage/v1/object/sign/club-media/clubs/signed-token",
    },
    error: null,
  };
}
resetState();

mock.module(web("lib/supabase/server.ts"), {
  namedExports: {
    createSupabaseServerClient: async () => ({
      storage: {
        from: (bucket) => ({
          createSignedUrl: async (path, ttl) => {
            state.calls.push({ bucket, path, ttl });
            return state.result;
          },
        }),
      },
    }),
  },
});

const media = await import(web("lib/media.ts"));
const identifiers = await import(web("lib/identifiers.ts"));
const route = await import(
  pathToFileURL(
    `${fileURLToPath(webRoot)}app/api/media/[...path]/route.ts`,
  ).href
);

function requestMedia(pathSegments) {
  return route.GET(new Request("http://localhost/api/media/test"), {
    params: Promise.resolve({ path: pathSegments }),
  });
}

test("canonical UUID validation rejects malformed forms at the app boundary", () => {
  assert.equal(identifiers.isCanonicalUuid(CLUB_A), true);
  assert.equal(identifiers.isCanonicalUuid(CLUB_A.toUpperCase()), true);
  for (const bad of [
    "",
    null,
    undefined,
    "not-a-uuid",
    "00000000-0000-4000-8000-00000000085",
    "00000000-0000-4000-8000-000000000851-extra",
    `{${CLUB_A}}`,
    `${CLUB_A}\\..`,
    "00000000-0000-4000-8000-00000000085g",
  ]) {
    assert.equal(identifiers.isCanonicalUuid(bad), false, String(bad));
  }
});

test("media path validation rejects raw and encoded backslashes, traversal and cross-format paths", () => {
  assert.equal(media.isSafeMediaObjectPath(SAFE_CLUB_PATH), true);
  assert.equal(media.isSafeMediaObjectPath(`clubs/${CLUB_A}/nested/photo.png`), true);
  assert.equal(media.isSafeMediaObjectPath(SAFE_UPLOAD_PATH), true);
  assert.equal(media.isSafeMediaObjectPath(`clubs/${CLUB_A}/photo-1.final.jpeg`), true);

  for (const bad of [
    "",
    null,
    undefined,
    "/clubs/" + CLUB_A + "/photo.png",
    `clubs/${CLUB_A}/photo.png/`,
    `clubs/${CLUB_A}//photo.png`,
    `clubs/${CLUB_A}/../${CLUB_B}/photo.png`,
    `clubs/${CLUB_A}/.%2e/photo.png`,
    `clubs\\${CLUB_A}\\photo.png`,
    `clubs/${CLUB_A}/\\evil.png`,
    `clubs/${CLUB_A}/%5Cevil.png`,
    `clubs/${CLUB_A}/%2fevil.png`,
    `clubs/${CLUB_A}/.hidden.png`,
    `clubs/not-a-uuid/photo.png`,
    `clubs/${CLUB_A.toUpperCase()}/photo.png`.replace(CLUB_A.toUpperCase(), "NOT-A-UUID"),
    `notclubs/${CLUB_A}/photo.png`,
    "uploads/../secret.png",
    "uploads/%2e%2e/secret.png",
    "uploads/.hidden.png",
    "uploads//photo.png",
    "uploads/\\evil.png",
  ]) {
    assert.equal(media.isSafeMediaObjectPath(bad), false, String(bad));
  }
});

test("legacy public Storage URLs are converted to stable portal media routes", () => {
  assert.equal(
    media.mediaRouteUrl(SAFE_CLUB_PATH),
    `/api/media/clubs/${CLUB_A}/photo.png`,
  );
  assert.equal(media.mediaRouteUrl(SAFE_UPLOAD_PATH), "/api/media/uploads/photo.png");
  assert.equal(media.mediaRouteUrl(`clubs/${CLUB_A}/..%2fevil.png`), null);

  const legacyAbsolute = `https://project.supabase.co/storage/v1/object/public/club-media/${SAFE_CLUB_PATH}?download=1`;
  assert.equal(media.resolveMediaSrc(legacyAbsolute), `/api/media/${SAFE_CLUB_PATH}`);
  assert.equal(
    media.resolveMediaSrc(`/object/public/club-media/${SAFE_UPLOAD_PATH}`),
    `/api/media/${SAFE_UPLOAD_PATH}`,
  );
  assert.equal(
    media.resolveMediaSrc(`/api/media/${SAFE_CLUB_PATH}`),
    `/api/media/${SAFE_CLUB_PATH}`,
  );
  assert.equal(media.resolveMediaSrc("https://images.example.invalid/a.jpg"), "https://images.example.invalid/a.jpg");
  assert.equal(media.resolveMediaSrc("/brand/logo.svg"), "/brand/logo.svg");
  assert.equal(media.resolveMediaSrc(""), null);
  assert.equal(media.resolveMediaSrc(null), null);
  assert.equal(media.resolveMediaSrc("not-a-url"), null);

  // Legacy URLs containing backslashes, traversal or encoded separators are
  // rejected rather than converted into a working secure URL.
  for (const bad of [
    `https://project.supabase.co/storage/v1/object/public/club-media/clubs/${CLUB_A}/%5Cevil.png`,
    `https://project.supabase.co/storage/v1/object/public/club-media/clubs/${CLUB_A}/%2e%2e/${CLUB_B}/evil.png`,
    `https://project.supabase.co/storage/v1/object/public/club-media/clubs/${CLUB_A}/..%2fevil.png`,
    `/object/public/club-media/uploads/%5Cevil.png`,
    `/api/media/clubs/${CLUB_A}/%5Cevil.png`,
    `/api/media/clubs/${CLUB_A}/..%2fevil.png`,
  ]) {
    assert.equal(media.resolveMediaSrc(bad), null, bad);
  }
  assert.match(media.MEDIA_EXPIRATION_NOTE, /60 seconds/);
});

test("media route issues a short-lived signed redirect through Storage RLS", async () => {
  resetState();
  const response = await requestMedia(["clubs", CLUB_A, "photo.png"]);
  assert.equal(response.status, 307);
  assert.equal(
    response.headers.get("location"),
    "http://127.0.0.1:54321/storage/v1/object/sign/club-media/clubs/signed-token",
  );
  assert.equal(response.headers.get("cache-control"), "private, no-store");
  assert.equal(response.headers.get("referrer-policy"), "no-referrer");
  assert.equal(response.headers.get("x-content-type-options"), "nosniff");
  assert.deepEqual(state.calls, [
    { bucket: "club-media", path: SAFE_CLUB_PATH, ttl: 60 },
  ]);
});

test("media route returns an identical 404 for unauthorized, missing and inactive objects", async () => {
  const cases = [
    { data: { signedUrl: null }, error: { statusCode: "404", message: "not found" } },
    { data: { signedUrl: null }, error: { statusCode: "403", message: "not authorized" } },
    { data: null, error: null },
    { data: { signedUrl: "" }, error: null },
  ];
  const responses = [];
  for (const result of cases) {
    resetState();
    state.result = result;
    const response = await requestMedia(["clubs", CLUB_A, "photo.png"]);
    assert.equal(response.status, 404);
    assert.equal(response.headers.get("cache-control"), "private, no-store");
    assert.equal(response.headers.get("location"), null);
    responses.push(await response.text());
  }
  assert.equal(new Set(responses).size, 1);
  assert.equal(responses[0], "Not found");
});

test("media route rejects unsafe and malformed object paths before Storage", async () => {
  const badPaths = [
    [],
    [""],
    ["."],
    [".."],
    ["clubs", CLUB_A, "..", CLUB_B, "photo.png"],
    ["clubs", CLUB_A, "\\evil.png"],
    ["clubs", CLUB_A, "%5Cevil.png"],
    ["clubs", CLUB_A, "photo.png", ""],
    ["clubs", "not-a-uuid", "photo.png"],
    ["clubs", CLUB_A, ".hidden.png"],
    ["uploads", "..", "secret.png"],
    ["clubs", `${CLUB_A}/photo.png`],
  ];
  for (const segments of badPaths) {
    resetState();
    const response = await requestMedia(segments);
    assert.equal(response.status, 404, JSON.stringify(segments));
    assert.equal(await response.text(), "Not found");
    assert.deepEqual(state.calls, [], JSON.stringify(segments));
  }
});
