export type SendVerificationCodeInput = {
  to: string;
  code: string;
  expiresInMinutes: number;
};

export interface EmailService {
  sendVerificationCode(input: SendVerificationCodeInput): Promise<void>;
}
