import type { EmailService } from "./types";

export const consoleEmailService: EmailService = {
  async sendVerificationCode({ to, code, expiresInMinutes }) {
    console.info(`[auth] OTP for ${to}: ${code} (expires in ${expiresInMinutes} minutes)`);
  },
};
