import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { env } from "@/lib/env";
import { createOtp, hashOtp } from "@/lib/auth/crypto";
import { normalizeEmail } from "@/lib/auth/input";
import { isSameOrigin } from "@/lib/auth/request";
import { getEmailService } from "@/lib/email";

export const runtime = "nodejs";

export async function POST(request: NextRequest) {
  if (!isSameOrigin(request)) return NextResponse.json({ error: "Invalid origin." }, { status: 403 });

  const body = await request.json().catch(() => null);
  const email = normalizeEmail(body?.email);
  if (!email) return NextResponse.json({ error: "Enter a valid email address." }, { status: 400 });

  const windowStart = new Date(Date.now() - env.otpRequestWindowMinutes * 60 * 1000);
  const recentCodes = await db.verificationCode.count({ where: { email, createdAt: { gte: windowStart } } });
  if (recentCodes >= env.otpRequestLimit) {
    return NextResponse.json({ error: "Too many attempts. Try again in a few minutes." }, { status: 429 });
  }

  const code = createOtp();
  const [, record] = await db.$transaction([
    db.verificationCode.updateMany({
      where: { email, used: false },
      data: { used: true },
    }),
    db.verificationCode.create({
      data: {
        email,
        code: hashOtp(email, code),
        expiresAt: new Date(Date.now() + env.otpTtlMinutes * 60 * 1000),
      },
    }),
  ]);

  try {
    await getEmailService().sendVerificationCode({ to: email, code, expiresInMinutes: env.otpTtlMinutes });
  } catch (error) {
    await db.verificationCode.delete({ where: { id: record.id } }).catch(() => undefined);
    console.error("[auth] Unable to deliver verification code", error);
    return NextResponse.json({ error: "Unable to send code. Try again shortly." }, { status: 503 });
  }

  return NextResponse.json({ ok: true });
}
