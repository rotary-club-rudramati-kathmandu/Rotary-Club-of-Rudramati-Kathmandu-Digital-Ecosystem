import { timingSafeEqual } from "node:crypto";
import { bootstrapRequestSchema, uuidSchema } from "@rotary/shared";
import { NextResponse, type NextRequest } from "next/server";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";

function jsonResponse(
  body: { error: string } | { ok: true; userId: string },
  status: number,
) {
  return NextResponse.json(body, {
    status,
    headers: {
      "Cache-Control": "no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
}

export async function POST(request: NextRequest) {
  const expectedToken = process.env.SUPER_ADMIN_BOOTSTRAP_TOKEN?.trim();
  const providedToken = request.headers
    .get("authorization")
    ?.replace(/^Bearer\s+/i, "");

  if (
    !expectedToken ||
    !/^[0-9a-f]{64}$/.test(expectedToken) ||
    !providedToken ||
    !/^[0-9a-f]{64}$/.test(providedToken) ||
    !timingSafeEqual(
      Buffer.from(expectedToken, "utf8"),
      Buffer.from(providedToken, "utf8"),
    )
  ) {
    return jsonResponse({ error: "Unauthorized." }, 401);
  }

  if (!request.headers.get("content-type")?.includes("application/json")) {
    return jsonResponse({ error: "Expected a JSON request." }, 415);
  }

  let rawBody: unknown;
  try {
    rawBody = await request.json();
  } catch {
    return jsonResponse({ error: "Invalid request body." }, 400);
  }

  const parsed = bootstrapRequestSchema.safeParse(rawBody);
  if (!parsed.success) {
    return jsonResponse({ error: "A verified account is required." }, 400);
  }

  const admin = createSupabaseAdminClient();
  const { data: accountData, error: accountError } =
    await admin.auth.admin.getUserById(parsed.data.userId);

  if (
    accountError ||
    !accountData.user ||
    accountData.user.email?.toLowerCase() !== parsed.data.email ||
    !accountData.user.email_confirmed_at
  ) {
    return jsonResponse(
      { error: "The account must exist and have a verified matching email." },
      400,
    );
  }

  const { data, error } = await admin.rpc("bootstrap_super_admin", {
    p_user_id: parsed.data.userId,
    p_email: parsed.data.email,
  });

  if (error) {
    if (error.message.includes("bootstrap_already_completed")) {
      return jsonResponse(
        { error: "Initial Super Admin bootstrap has already been completed." },
        409,
      );
    }

    return jsonResponse(
      { error: "The initial administrator could not be established." },
      400,
    );
  }

  const userId = uuidSchema.safeParse(data);
  if (!userId.success) {
    throw new Error("The database returned an invalid bootstrap identifier.");
  }

  return jsonResponse({ ok: true, userId: userId.data }, 200);
}
