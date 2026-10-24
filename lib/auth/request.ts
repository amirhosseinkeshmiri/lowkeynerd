import type { NextRequest } from "next/server";
import { env } from "@/lib/env";

export function isSameOrigin(request: NextRequest) {
  const origin = request.headers.get("origin");
  if (!origin) return true;

  try {
    return env.allowedOrigins.has(new URL(origin).origin);
  } catch {
    return false;
  }
}
