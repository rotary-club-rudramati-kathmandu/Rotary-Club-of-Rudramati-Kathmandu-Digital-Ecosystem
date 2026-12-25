import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

const nextConfig = (await import("../next.config.ts")).default;
const contentActions = readFileSync(
  new URL("../app/actions/content.ts", import.meta.url),
  "utf8",
);

function limitBytes(value) {
  const match = /^(\d+(?:\.\d+)?)\s*(mb|kb|b)$/i.exec(String(value));
  assert.ok(match, `Unsupported serverActions bodySizeLimit: ${value}`);
  const multiplier = match[2].toLowerCase() === "mb" ? 1024 * 1024 : match[2].toLowerCase() === "kb" ? 1024 : 1;
  return Math.floor(Number(match[1]) * multiplier);
}

test("Server Actions body limit accommodates the 5 MB admin media upload limit", () => {
  const maxUpload = /const MAX_UPLOAD_BYTES = (\d+) \* 1024 \* 1024;/.exec(contentActions);
  assert.ok(maxUpload, "MAX_UPLOAD_BYTES must be defined in content actions");
  const maxUploadBytes = Number(maxUpload[1]) * 1024 * 1024;

  const bodyLimit = limitBytes(nextConfig.experimental?.serverActions?.bodySizeLimit);
  assert.ok(
    bodyLimit > maxUploadBytes,
    "Server Actions bodySizeLimit must exceed MAX_UPLOAD_BYTES to leave room for multipart overhead",
  );
  assert.ok(
    bodyLimit <= 8 * 1024 * 1024,
    "Server Actions bodySizeLimit must stay bounded to limit large unauthenticated request bodies",
  );
});
