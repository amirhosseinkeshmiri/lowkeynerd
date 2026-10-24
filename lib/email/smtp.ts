import nodemailer from "nodemailer";
import { env } from "@/lib/env";
import type { EmailService } from "./types";

export const smtpEmailService: EmailService = {
  async sendVerificationCode({ to, code, expiresInMinutes }) {
    if (!env.smtpHost || !env.smtpUser || !env.smtpPass) {
      throw new Error("SMTP_HOST, SMTP_USER, and SMTP_PASS are required when EMAIL_PROVIDER=smtp.");
    }

    const transporter = nodemailer.createTransport({
      host: env.smtpHost,
      port: env.smtpPort,
      secure: env.smtpSecure,
      auth: { user: env.smtpUser, pass: env.smtpPass },
    });

    try {
      await transporter.sendMail({
        from: env.emailFrom,
        to,
        subject: `${code} is your lowkeynerd code`,
        text: `Your lowkeynerd verification code is ${code}. It expires in ${expiresInMinutes} minutes.`,
      });
    } finally {
      transporter.close();
    }
  },
};
