import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const timestamp = new Date().toISOString();
  const uptimeSeconds = Math.floor(process.uptime());
  const livenessOnly = request.nextUrl.searchParams.get("mode") === "live";

  if (livenessOnly) {
    return NextResponse.json(
      { status: "ok", check: "liveness", timestamp, uptimeSeconds },
      { headers: { "Cache-Control": "no-store" } },
    );
  }

  const startedAt = performance.now();
  try {
    await db.$queryRaw`SELECT 1`;
    return NextResponse.json(
      {
        status: "ok",
        check: "readiness",
        timestamp,
        uptimeSeconds,
        database: { status: "connected", latencyMs: Math.round(performance.now() - startedAt) },
      },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch (error) {
    console.error("[health] Database readiness check failed", error);
    return NextResponse.json(
      { status: "unavailable", check: "readiness", timestamp, uptimeSeconds, database: { status: "unavailable" } },
      { status: 503, headers: { "Cache-Control": "no-store" } },
    );
  }
}
