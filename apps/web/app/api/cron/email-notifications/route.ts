import { connection } from "next/server";
import { processNotificationQueue } from "@/lib/notifications/queue";

async function run(request: Request) {
  await connection();
  const secret = process.env.CRON_SECRET?.trim();
  if (!secret) {
    return Response.json(
      { ok: false, error: "cron_not_configured" },
      { status: 503 },
    );
  }

  const authorization = request.headers.get("authorization");
  if (authorization !== `Bearer ${secret}`) {
    return Response.json({ ok: false, error: "unauthorized" }, { status: 401 });
  }

  const summary = await processNotificationQueue({
    limitEvents: 20,
    limitDeliveries: 40,
  });
  return Response.json(
    {
      ok: summary.ok,
      processedEvents: summary.processedEvents,
      processedDeliveries: summary.processedDeliveries,
      skippedDeliveries: summary.skippedDeliveries,
      code: summary.code,
    },
    { status: summary.ok ? 200 : 503 },
  );
}

export async function GET(request: Request) {
  return run(request);
}

export async function POST(request: Request) {
  return run(request);
}
