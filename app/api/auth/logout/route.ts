import { NextRequest, NextResponse } from "next/server";
import { isSameOrigin } from "@/lib/auth/request";
import { revokeCurrentSession } from "@/lib/auth/session";

export const runtime = "nodejs";

export async function POST(request: NextRequest) {
  if (!isSameOrigin(request)) return NextResponse.json({ error: "Invalid origin." }, { status: 403 });
  await revokeCurrentSession();
  return NextResponse.json({ ok: true });
}
