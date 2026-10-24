import "server-only";
import { env } from "@/lib/env";
import { consoleEmailService } from "./console";
import { resendEmailService } from "./resend";
import { smtpEmailService } from "./smtp";
import type { EmailService } from "./types";

const providers: Record<string, EmailService> = {
  console: consoleEmailService,
  resend: resendEmailService,
  smtp: smtpEmailService,
};

export function getEmailService() {
  const service = providers[env.emailProvider];
  if (!service) {
    throw new Error(`Unknown EMAIL_PROVIDER '${env.emailProvider}'. Add its adapter in lib/email/index.ts.`);
  }
  if (process.env.NODE_ENV === "production" && env.emailProvider === "console") {
    throw new Error("EMAIL_PROVIDER=console is disabled in production.");
  }
  return service;
}

export type { EmailService, SendVerificationCodeInput } from "./types";
