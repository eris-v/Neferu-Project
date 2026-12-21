import crypto from "node:crypto";
import nodemailer from "nodemailer";
import { Resend } from "resend";
import config from "../config/config.js";
import ApiError from "../utils/ApiError.js";

const CODE_TTL_MS = 10 * 60 * 1000;
const MAX_ATTEMPTS = 5;
const LOCKOUT_MS = 15 * 60 * 1000;

const resend = process.env.RESEND_API_KEY
    ? new Resend(process.env.RESEND_API_KEY)
    : null;

const smtpTransporter =
    process.env.SMTP_USER && process.env.SMTP_PASS
        ? nodemailer.createTransport(
              process.env.SMTP_HOST
                  ? {
                        host: process.env.SMTP_HOST,
                        port: Number(process.env.SMTP_PORT) || 587,
                        secure: Number(process.env.SMTP_PORT) === 465,
                        connectionTimeout: 8000,
                        greetingTimeout: 8000,
                        socketTimeout: 10000,
                        auth: {
                            user: process.env.SMTP_USER,
                            pass: process.env.SMTP_PASS.replace(/\s+/g, ""),
                        },
                    }
                  : {
                        service: "gmail",
                        connectionTimeout: 8000,
                        greetingTimeout: 8000,
                        socketTimeout: 10000,
                        auth: {
                            user: process.env.SMTP_USER,
                            pass: process.env.SMTP_PASS.replace(/\s+/g, ""),
                        },
                    }
          )
        : null;

function hashCode(code) {
    const pepper = process.env.TWO_FA_PEPPER || config.jwtSecret || "";
    return crypto.createHash("sha256").update(`${pepper}:${code}`).digest("hex");
}

export function generateSixDigitCode() {
    return crypto.randomInt(0, 1_000_000).toString().padStart(6, "0");
}

export function createChallengeRecord(code) {
    return {
        codeHash: hashCode(code),
        expiresAt: new Date(Date.now() + CODE_TTL_MS),
        attempts: 0,
        lockedUntil: null,
    };
}

export function clearChallengeRecord() {
    return {
        codeHash: null,
        expiresAt: null,
        attempts: 0,
        lockedUntil: null,
    };
}

export function verifyChallengeRecord(record, code) {
    if (!record?.codeHash || !record?.expiresAt) {
        return { ok: false, reason: "No active verification code." };
    }
    if (record.lockedUntil && new Date(record.lockedUntil) > new Date()) {
        return { ok: false, reason: "Too many attempts. Try again later." };
    }
    if (new Date(record.expiresAt) <= new Date()) {
        return { ok: false, reason: "Verification code has expired." };
    }

    const incomingHash = hashCode(String(code || "").trim());
    const a = Buffer.from(record.codeHash, "hex");
    const b = Buffer.from(incomingHash, "hex");
    const matches = a.length === b.length && crypto.timingSafeEqual(a, b);

    if (!matches) {
        record.attempts = (record.attempts || 0) + 1;
        if (record.attempts >= MAX_ATTEMPTS) {
            record.lockedUntil = new Date(Date.now() + LOCKOUT_MS);
            record.attempts = 0;
        }
        return { ok: false, reason: "Invalid verification code." };
    }

    return { ok: true };
}

export async function sendTwoFactorEmail({ to, code, purpose = "login" }) {
    const subject =
        purpose === "setup"
            ? "Confirm your Neferu two-factor authentication code"
            : "Your Neferu sign-in verification code";

    const text = `Your Neferu verification code is ${code}. It expires in 10 minutes.`;
    const html = `
        <div style="font-family: Arial, sans-serif; max-width: 440px; margin: 0 auto; padding: 24px; background: #FAF7F0; border: 1px solid #E5DAC4; border-radius: 12px; color: #221B12;">
            <p style="margin: 0 0 8px; font-size: 12px; letter-spacing: 0.18em; text-transform: uppercase; color: #8F6412; font-weight: bold;">Neferu Security</p>
            <h2 style="margin: 0 0 12px; font-size: 20px; color: #221B12;">${subject}</h2>
            <p style="margin: 0 0 18px; font-size: 14px; color: #594D3E;">Enter the 6-digit code below to continue. This code expires in 10 minutes.</p>
            <div style="font-size: 28px; font-weight: bold; letter-spacing: 0.28em; text-align: center; padding: 14px; background: #FFFFFF; border: 1px solid #E5DAC4; border-radius: 8px; color: #123499;">${code}</div>
        </div>
    `;

    const emailJsServiceId = process.env.EMAILJS_SERVICE_ID;
    const emailJsTemplateId = process.env.EMAILJS_TEMPLATE_ID;
    const emailJsPublicKey = process.env.EMAILJS_PUBLIC_KEY;
    const emailJsPrivateKey = process.env.EMAILJS_PRIVATE_KEY;

    if (emailJsServiceId && emailJsTemplateId && emailJsPublicKey) {
        const response = await fetch(
            "https://api.emailjs.com/api/v1.0/email/send",
            {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    service_id: emailJsServiceId,
                    template_id: emailJsTemplateId,
                    user_id: emailJsPublicKey,
                    ...(emailJsPrivateKey
                        ? { accessToken: emailJsPrivateKey }
                        : {}),
                    template_params: {
                        to_email: to,
                        email: to,
                        subject,
                        code,
                        passcode: code,
                        time: "10 minutes",
                        message: text,
                    },
                }),
            }
        );

        if (!response.ok) {
            const errText = await response.text().catch(() => "");
            throw new ApiError(
                502,
                errText ||
                    `Failed to send email via EmailJS (${response.status}).`
            );
        }

        return { deliveredVia: "emailjs" };
    }

    if (smtpTransporter) {
        try {
            await smtpTransporter.sendMail({
                from: `Neferu <${process.env.SMTP_USER}>`,
                to,
                subject,
                text,
                html,
            });
            return { deliveredVia: "smtp" };
        } catch (err) {
            throw new ApiError(
                502,
                `Failed to send email via Gmail SMTP: ${err.message}`
            );
        }
    }

    if (resend && process.env.MAIL_FROM) {
        const { error } = await resend.emails.send({
            from: process.env.MAIL_FROM,
            to,
            subject,
            text,
            html,
        });

        if (error) {
            throw new ApiError(
                502,
                error.message || "Failed to send verification email."
            );
        }

        return { deliveredVia: "email" };
    }

    if (config.nodeEnv !== "production") {
        console.log(
            `[Neferu 2FA - DEV MODE] Verification code for ${to} (${purpose}): ${code}`
        );
        return { deliveredVia: "dev", devCode: code };
    }

    throw new ApiError(
        503,
        "Email provider is not configured (EMAILJS_SERVICE_ID / EMAILJS_TEMPLATE_ID / EMAILJS_PUBLIC_KEY)."
    );
}

export const twoFactorService = {
    generateSixDigitCode,
    createChallengeRecord,
    clearChallengeRecord,
    verifyChallengeRecord,
    sendTwoFactorEmail,
};
