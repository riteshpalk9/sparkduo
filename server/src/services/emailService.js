/**
 * SparkDuo Email & OTP Delivery Service
 * Supports:
 * 1. Gmail SMTP (via nodemailer when GMAIL_USER & GMAIL_APP_PASSWORD / SMTP_USER & SMTP_PASS are set)
 * 2. High-Visibility Terminal Console OTP Logger (Default in development for zero-dependency local testing)
 */

import nodemailer from 'nodemailer';
import crypto from 'crypto';
import config from '../config/index.js';

// In-memory registry of recent dev/console OTPs for automated test verification and debugging
const devOtpRegistry = new Map();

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
 * Dispatch an OTP email or log to terminal console
 */
export async function sendOtpEmail({ email, otp, type = 'verification' }) {
  const cleanEmail = email.toLowerCase().trim();
  const isPasswordReset = type === 'password_reset';
  const subject = isPasswordReset 
    ? 'SparkDuo: Password Reset Verification Code'
    : 'SparkDuo: Verify Your Dating Account';

  // Always register in dev registry for instant dev retrieval
  devOtpRegistry.set(cleanEmail, {
    otp,
    type,
    timestamp: Date.now()
  });

  const hasGmailCreds = Boolean(config.gmailUser && config.gmailAppPassword);

  // If Gmail credentials exist and not strictly offline, attempt sending via SMTP
  if (hasGmailCreds) {
    try {
      const transporter = nodemailer.createTransport({
        service: 'gmail',
        auth: {
          user: config.gmailUser,
          pass: config.gmailAppPassword,
        },
      });

      const htmlBody = `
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

      await transporter.sendMail({
        from: config.emailFrom || `"SparkDuo" <${config.gmailUser}>`,
        to: cleanEmail,
        subject,
        text: `Your SparkDuo verification code is: ${otp}. Valid for 10 minutes.`,
        html: htmlBody,
      });

      console.log(`✉️ [Email Service] Successfully sent ${type} OTP to ${cleanEmail} via Gmail`);
      return { delivered: true, provider: 'gmail' };
    } catch (err) {
      console.warn(`⚠️ [Email Service] Gmail delivery failed (${err.message}). Falling back to console banner.`);
    }
  }

  // Visual Console Banner (Fallback or Dev Mode)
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

