import type { NextRequest } from "next/server";
import { env } from "@/lib/env";

export function isSameOrigin(request: NextRequest) {
  const origin = request.headers.get("origin");
  if (origin) {
    try {
      return env.allowedOrigins.has(new URL(origin).origin);
    } catch {
      return false;
    }
  }

  const secFetchSite = request.headers.get("sec-fetch-site");
  if (secFetchSite === "same-origin") return true;
  if (secFetchSite && secFetchSite !== "none") return false;

  const referer = request.headers.get("referer");
  if (referer) {
    try {
      return env.allowedOrigins.has(new URL(referer).origin);
    } catch {
      return false;
    }
  }

  return process.env.NODE_ENV !== "production";
}
