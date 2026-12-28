import nodemailer from "nodemailer";
import { env } from "./env";

/**
 * Email via SMTP (env vars). CUSTOMIZE PER APP: swap this file's transport
 * for Resend / SES / etc. without touching the rest of the auth logic.
 *
 * Dev fallback: if SMTP is not configured and NODE_ENV != production, the OTP
 * is logged to the backend console. It is NEVER returned in an API response.
 */
export async function sendOtpEmail(email: string, code: string, purpose: string): Promise<void> {
  const subject =
    purpose === "verify-email" ? `Verify your email — ${env.appName}` : `Reset your password — ${env.appName}`;
  const text = `Your ${env.appName} code is ${code}. It expires in 10 minutes. If you did not request this, ignore this email.`;

  if (!process.env.SMTP_HOST) {
    if (env.isProduction) {
      console.error("[mailer] SMTP_HOST is not configured; cannot send OTP email.");
      return;
    }
    console.log(`[DEV OTP] email=${email} purpose=${purpose} code=${code}`);
    return;
  }

  const transporter = nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port: Number(process.env.SMTP_PORT ?? 587),
    secure: process.env.SMTP_SECURE === "true", // true for port 465
    auth:
      process.env.SMTP_USER && process.env.SMTP_PASS
        ? { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS }
        : undefined,
  });
  await transporter.sendMail({
    from: process.env.SMTP_FROM ?? `${env.appName} <no-reply@example.com>`,
    to: email,
    subject,
    text,
    html: `<p>Your ${env.appName} code is <strong>${code}</strong>.</p><p>It expires in 10 minutes. If you did not request this, ignore this email.</p>`,
  });
}
