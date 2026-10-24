import { env } from "@/lib/env";
import type { EmailService } from "./types";

export const resendEmailService: EmailService = {
  async sendVerificationCode({ to, code, expiresInMinutes }) {
    if (!env.resendApiKey) throw new Error("RESEND_API_KEY is required when EMAIL_PROVIDER=resend.");

    const response = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${env.resendApiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from: env.emailFrom,
        to: [to],
        subject: `${code} is your lowkeynerd code`,
        text: `Your lowkeynerd verification code is ${code}. It expires in ${expiresInMinutes} minutes.`,
      }),
    });

    if (!response.ok) throw new Error(`Resend rejected the email (${response.status}).`);
  },
};
