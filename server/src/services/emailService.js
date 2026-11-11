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
 * Inspired by classic editorial & warm correspondence platforms (Pottermore style),
 * tailored specifically for SparkDuo's intentional, high-signal dating brand.
 */
function buildOtpEmailContent({ otp, isPasswordReset }) {
  const subject = isPasswordReset
    ? `${otp} is your SparkDuo Password Reset code`
    : `${otp} is your SparkDuo Verification Code`;

  const headingText = isPasswordReset
    ? 'Reset your SparkDuo password...'
    : "We're so glad you could join us...";

  const introText = isPasswordReset
    ? 'We received a request to reset the password for your <strong style="color: #1A1B20;">sparkduo.in</strong> dating account.'
    : 'Thank you for registering on <strong style="color: #1A1B20;">sparkduo.in</strong>, where intentional human connection, verified 5-dimension compatibility, and 2-choice daily pairings await.';

  const actionText = isPasswordReset
    ? 'To continue, please enter this security confirmation code to set your new password:'
    : 'To continue, please enter this confirmation code in the app to verify your address:';

  const html = `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${subject}</title>
</head>
<body style="margin: 0; padding: 0; background-color: #EFECE6; -webkit-font-smoothing: antialiased; word-break: break-word;">
  <!-- Outer Canvas Table -->
  <table role="presentation" width="100%" border="0" cellspacing="0" cellpadding="0" style="background-color: #EFECE6; padding: 40px 12px;">
    <tr>
      <td align="center">
        <!-- Main Card Container -->
        <table role="presentation" width="100%" border="0" cellspacing="0" cellpadding="0" style="max-width: 580px; background-color: #FFFFFF; border-radius: 6px; box-shadow: 0 4px 20px rgba(0,0,0,0.06); overflow: hidden;">
          
          <!-- Top Deep Terracotta Header with Logo & Brand Name -->
          <tr>
            <td style="background-color: #8C2B1D; padding: 28px 40px; text-align: center;">
              <table role="presentation" align="center" border="0" cellspacing="0" cellpadding="0">
                <tr>
                  <td style="vertical-align: middle; padding-right: 12px;">
                    <img src="https://sparkduo.in/logo/sparkduo_logo.png" width="36" height="36" alt="SparkDuo" style="display: block; border-radius: 8px; border: 0;">
                  </td>
                  <td style="vertical-align: middle; text-align: left;">
                    <div style="font-family: 'Fraunces', Georgia, 'Times New Roman', serif; font-size: 26px; font-weight: 700; color: #FFFFFF; letter-spacing: -0.02em; line-height: 1;">
                      SparkDuo
                    </div>
                    <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; font-size: 11px; text-transform: uppercase; letter-spacing: 0.16em; color: #F5D3CE; margin-top: 5px;">
                      Intentional Dating
                    </div>
                  </td>
                </tr>
              </table>
            </td>
          </tr>

          <!-- Main Editorial Body -->
          <tr>
            <td style="padding: 44px 48px 36px 48px;">
              <h1 style="margin: 0 0 24px 0; font-family: 'Fraunces', Georgia, 'Times New Roman', serif; font-size: 26px; font-weight: normal; color: #1A1B20; line-height: 1.3;">
                ${headingText}
              </h1>

              <p style="margin: 0 0 16px 0; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; font-size: 15px; line-height: 1.6; color: #2C2D35;">
                Hello,
              </p>

              <p style="margin: 0 0 24px 0; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; font-size: 15px; line-height: 1.65; color: #40414A;">
                ${introText}
              </p>

              <p style="margin: 0 0 20px 0; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; font-size: 15px; line-height: 1.6; color: #40414A;">
                ${actionText}
              </p>

              <!-- Central Warm Highlight OTP Block -->
              <table role="presentation" width="100%" border="0" cellspacing="0" cellpadding="0" style="margin: 0 0 28px 0;">
                <tr>
                  <td align="center" style="background-color: #FAF8F5; border: 1.5px solid #E5DFD5; border-radius: 8px; padding: 24px 16px;">
                    <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; font-size: 11px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.16em; color: #8C2B1D; margin-bottom: 8px;">
                      ${isPasswordReset ? 'Password Reset Code' : 'Verification Code'}
                    </div>
                    <div style="font-family: 'SF Pro Display', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, monospace; font-size: 40px; font-weight: 800; letter-spacing: 12px; color: #1A1B20; line-height: 1; padding: 6px 0 6px 12px;">
                      ${otp}
                    </div>
                    <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; font-size: 12px; color: #7B7C85; margin-top: 10px;">
                      Expires in 10 minutes &bull; Do not share this code with anyone
                    </div>
                  </td>
                </tr>
              </table>

              <p style="margin: 0 0 14px 0; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; font-size: 14px; line-height: 1.6; color: #52535E;">
                We hope you enjoy what you discover.
              </p>

              <p style="margin: 0 0 24px 0; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; font-size: 13px; line-height: 1.5; color: #8E8F99;">
                This is an automatically generated email, please do not reply.
              </p>

              <p style="margin: 0; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; font-size: 14px; line-height: 1.6; color: #2C2D35;">
                Warmest wishes,<br>
                <strong style="color: #1A1B20;">The SparkDuo team</strong>
              </p>
            </td>
          </tr>

          <!-- Footer -->
          <tr>
            <td style="background-color: #FAF9F6; border-top: 1px solid #ECE7DE; padding: 20px 48px; text-align: center;">
              <span style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; font-size: 11px; color: #9A9AA4;">
                &copy; ${new Date().getFullYear()} SparkDuo Inc. All rights reserved. &bull; <a href="https://sparkduo.in" style="color: #8C2B1D; text-decoration: none;">sparkduo.in</a>
              </span>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>
  `.trim();

  const text = `Your SparkDuo ${isPasswordReset ? 'password reset' : 'verification'} code is: ${otp}\n\nThis code will expire in 10 minutes. If you did not initiate this request, you can safely ignore this message.\n\nSparkDuo - Intentional, High-Signal Dating`;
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
    } catch { }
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

