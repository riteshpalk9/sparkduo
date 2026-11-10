/**
 * SparkDuo Email & OTP Delivery Service
 * Supports:
 * 1. Brevo Transactional Email HTTPS API (Port 443 — works on Render Free Tier & cloud hosts blocking SMTP)
 * 2. Gmail SMTP via nodemailer (Local dev / hosts allowing outbound ports 465/587, with strict timeouts)
 * 3. High-Visibility Terminal Console OTP Logger (Development / offline automated tests only)
 */

import nodemailer from 'nodemailer';
import crypto from 'crypto';
import config from '../config/index.js';

// In-memory registry of recent dev/console OTPs for automated test verification and debugging
const devOtpRegistry = new Map();

const RESERVED_TEST_EMAIL_RE = /@(example\.(com|org|net)|localhost|sparkduo\.test)$/i;

/**
 * Parse EMAIL_FROM ("Display Name <addr@domain.com>" or "addr@domain.com")
 */
export function parseSender(emailFrom, fallbackEmail = 'hello.sparkduo@gmail.com') {
  const raw = (emailFrom || '').trim();
  const match = raw.match(/^\s*"?([^"<]+?)"?\s*<\s*([^>\s]+@[^>\s]+)\s*>\s*$/);
  if (match) {
    return { name: match[1].trim(), email: match[2].trim() };
  }
  if (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(raw)) {
    return { name: 'SparkDuo', email: raw };
  }
  return { name: 'SparkDuo', email: fallbackEmail };
}

/**
 * Build branded OTP email HTML and plain-text payloads
 */
function buildOtpEmailContent({ otp, isPasswordReset }) {
  const subject = isPasswordReset
    ? 'SparkDuo: Password Reset Verification Code'
    : 'SparkDuo: Verify Your Dating Account';

  const html = `
    <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; max-width: 520px; margin: 0 auto; padding: 32px 24px; background: #ffffff; border: 1px solid #f0e6e6; border-radius: 16px;">
      <div style="text-align: center; margin-bottom: 24px;">
        <h1 style="color: #e11d48; font-size: 26px; font-weight: 800; letter-spacing: -0.5px; margin: 0;">SparkDuo</h1>
        <p style="color: #64748b; font-size: 14px; margin-top: 4px;">Intentional, High-Signal Dating</p>
      </div>
      
      <div style="background: #fff1f2; border: 1px solid #ffe4e6; border-radius: 12px; padding: 24px; text-align: center; margin-bottom: 24px;">
        <p style="color: #881337; font-size: 15px; font-weight: 600; margin: 0 0 12px 0;">
          ${isPasswordReset ? 'Your Password Reset Code' : 'Your Verification Code'}
        </p>
        <div style="font-size: 38px; font-weight: 900; letter-spacing: 6px; color: #e11d48; padding: 12px 0; background: #ffffff; border-radius: 8px; border: 1px dashed #fda4af;">
          ${otp}
        </div>
        <p style="color: #9f1239; font-size: 13px; margin: 12px 0 0 0;">
          Expires in 10 minutes. Do not share this code with anyone.
        </p>
      </div>

      <p style="color: #475569; font-size: 14px; line-height: 1.6; margin-bottom: 16px;">
        ${isPasswordReset
          ? 'You requested to reset your password. If you did not initiate this request, you can safely ignore this email.'
          : 'Welcome to SparkDuo! Enter this code in your browser or phone app to verify your identity and unlock your daily Duo drops.'}
      </p>

      <hr style="border: none; border-top: 1px solid #f1f5f9; margin: 24px 0;" />
      <p style="color: #94a3b8; font-size: 12px; text-align: center; margin: 0;">
        &copy; ${new Date().getFullYear()} SparkDuo Inc. All rights reserved.
      </p>
    </div>
  `;

  const text = `Your SparkDuo ${isPasswordReset ? 'password reset' : 'verification'} code is: ${otp}. Valid for 10 minutes.`;
  return { subject, html, text };
}

/**
 * Generate a cryptographically secure 6-digit numeric OTP
 */
export function generateNumericOtp() {
  return crypto.randomInt(100000, 1000000).toString();
}

/**
 * Hash an OTP using SHA-256 for secure storage in database
 */
export function hashOtp(otp) {
  return crypto.createHash('sha256').update(String(otp)).digest('hex');
}

/**
 * Constant-time verification of raw OTP against stored SHA-256 hash
 */
export function verifyOtpHash(rawOtp, storedHash) {
  if (!rawOtp || !storedHash) return false;
  const computedHash = hashOtp(rawOtp);
  const bufA = Buffer.from(computedHash, 'hex');
  const bufB = Buffer.from(storedHash, 'hex');
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

/**
 * Retrieve the latest console OTP for an email (used by tests & dev console)
 */
export function getLastConsoleOtp(email) {
  if (!email) return null;
  const record = devOtpRegistry.get(email.toLowerCase().trim());
  if (!record) return null;
  // If expired (>10 minutes), clean up
  if (Date.now() - record.timestamp > 10 * 60 * 1000) {
    devOtpRegistry.delete(email.toLowerCase().trim());
    return null;
  }
  return record.otp;
}

/**
 * Dispatch an OTP email via Brevo HTTPS API (Port 443)
 */
export async function sendViaBrevo({ apiKey, sender, toEmail, subject, html, text }) {
  const res = await fetch('https://api.brevo.com/v3/smtp/email', {
    method: 'POST',
    headers: {
      'accept': 'application/json',
      'api-key': apiKey,
      'content-type': 'application/json',
    },
    body: JSON.stringify({
      sender,
      to: [{ email: toEmail }],
      subject,
      htmlContent: html,
      textContent: text,
    }),
    signal: AbortSignal.timeout(12000),
  });

  if (!res.ok) {
    const errText = await res.text().catch(() => '');
    let detail = errText;
    try {
      const parsed = JSON.parse(errText);
      detail = parsed.message || parsed.code || errText;
    } catch {}
    throw new Error(`Brevo API error (${res.status}): ${detail || res.statusText}`);
  }

  return await res.json().catch(() => ({ ok: true }));
}

/**
 * Dispatch an OTP email or log to terminal console (non-production only)
 */
export async function sendOtpEmail({ email, otp, type = 'verification' }) {
  const cleanEmail = email.toLowerCase().trim();
  const isPasswordReset = type === 'password_reset';
  const { subject, html, text } = buildOtpEmailContent({ otp, isPasswordReset });

  // Register in dev registry only outside production for local dev & automated tests
  if (!config.isProd) {
    devOtpRegistry.set(cleanEmail, {
      otp,
      type,
      timestamp: Date.now()
    });
  }

  const skipExternalDelivery = Boolean(
    config.disableEmailDelivery ||
    process.env.DISABLE_EMAIL_DELIVERY === 'true' ||
    process.env.NODE_ENV === 'test' ||
    RESERVED_TEST_EMAIL_RE.test(cleanEmail)
  );

  if (!skipExternalDelivery) {
    const brevoApiKey = config.brevoApiKey || process.env.BREVO_API_KEY;
    if (brevoApiKey) {
      try {
        const sender = parseSender(
          config.emailFrom || process.env.EMAIL_FROM,
          config.gmailUser || 'hello.sparkduo@gmail.com'
        );
        await sendViaBrevo({
          apiKey: brevoApiKey,
          sender,
          toEmail: cleanEmail,
          subject,
          html,
          text,
        });
        console.log(`✉️ [Email Service] Successfully sent ${type} OTP to ${cleanEmail} via Brevo HTTPS API`);
        return { delivered: true, provider: 'brevo' };
      } catch (err) {
        console.error(`⚠️ [Email Service] Brevo delivery failed (${err.message}).`);
      }
    }

    const hasGmailCreds = Boolean(config.gmailUser && config.gmailAppPassword);
    if (hasGmailCreds) {
      try {
        const transporter = nodemailer.createTransport({
          service: 'gmail',
          auth: {
            user: config.gmailUser,
            pass: config.gmailAppPassword,
          },
          connectionTimeout: 8000,
          greetingTimeout: 8000,
          socketTimeout: 10000,
        });

        await transporter.sendMail({
          from: config.emailFrom || `"SparkDuo" <${config.gmailUser}>`,
          to: cleanEmail,
          subject,
          text,
          html,
        });

        console.log(`✉️ [Email Service] Successfully sent ${type} OTP to ${cleanEmail} via Gmail SMTP`);
        return { delivered: true, provider: 'gmail' };
      } catch (err) {
        console.warn(`⚠️ [Email Service] Gmail SMTP delivery failed (${err.message}).`);
      }
    }
  }

  // Zero-Trust Production Guard: never log plaintext OTPs or claim delivery succeeded when email failed
  if (config.isProd) {
    console.error(`🚨 [Email Service] Production email delivery unavailable for ${type} (${cleanEmail}). Configure BREVO_API_KEY.`);
    const deliveryErr = new Error('Unable to send verification email right now. Please try again in a moment.');
    deliveryErr.status = 502;
    deliveryErr.code = 'EMAIL_DELIVERY_FAILED';
    throw deliveryErr;
  }

  // Visual Console Banner (Development & automated test fallback only)
  console.log('\n' + '═'.repeat(60));
  console.log(` 💌 [SPARKDUO CONSOLE OTP]`);
  console.log('─'.repeat(60));
  console.log(` Target Email : ${cleanEmail}`);
  console.log(` Purpose      : ${isPasswordReset ? 'Password Reset' : 'Email Verification'}`);
  console.log(` Verification : ▶▶  ${otp}  ◀◀`);
  console.log(` Valid For    : 10 minutes`);
  console.log('═'.repeat(60) + '\n');

  return { delivered: true, provider: 'console', otp };
}

