import { NextRequest, NextResponse } from "next/server";
import { Role } from "@/generated/prisma/client";
import { db } from "@/lib/db";
import { env } from "@/lib/env";
import { otpMatches } from "@/lib/auth/crypto";
import { normalizeCode, normalizeEmail } from "@/lib/auth/input";
import { isSameOrigin } from "@/lib/auth/request";
import { createSession } from "@/lib/auth/session";

export const runtime = "nodejs";

export async function POST(request: NextRequest) {
  if (!isSameOrigin(request)) return NextResponse.json({ error: "Invalid origin." }, { status: 403 });

  const body = await request.json().catch(() => null);
  const email = normalizeEmail(body?.email);
  const code = normalizeCode(body?.code);
  if (!email || !code) return NextResponse.json({ error: "Invalid email or code." }, { status: 400 });

  const verification = await db.verificationCode.findFirst({
    where: { email, used: false, expiresAt: { gt: new Date() } },
    orderBy: { createdAt: "desc" },
  });

  if (!verification || !otpMatches(verification.code, email, code)) {
    if (verification) {
      // Five failed guesses atomically consume the code even under concurrent requests.
      await db.$executeRaw`
        UPDATE "verification_codes"
        SET "attempts" = "attempts" + 1,
            "used" = ("attempts" + 1 >= 5)
        WHERE "id" = ${verification.id} AND "used" = false
      `;
    }
    return NextResponse.json({ error: "That code is invalid or expired." }, { status: 401 });
  }

  const user = await db.$transaction(async (tx) => {
    const claimed = await tx.verificationCode.updateMany({
      where: { id: verification.id, used: false, attempts: { lt: 5 }, expiresAt: { gt: new Date() } },
      data: { used: true },
    });
    if (claimed.count !== 1) return null;

    return tx.user.upsert({
      where: { email },
      update: {},
      create: { email, role: env.adminEmails.has(email) ? Role.admin : Role.user },
    });
  });

  if (!user) return NextResponse.json({ error: "That code has already been used." }, { status: 409 });
  await createSession(user.id);
  return NextResponse.json({ ok: true });
}
