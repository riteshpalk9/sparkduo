// Centralized configuration loader for SparkDuo backend
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Load .env from server directory first, then root working directory
dotenv.config({ path: path.resolve(__dirname, '../../.env') });
dotenv.config();

const DEFAULT_PORT = 5000;
const DEFAULT_ALLOWED_ORIGINS = [
  'https://sparkduo.in',
  'https://www.sparkduo.in',
  'http://localhost:5173',
  'http://127.0.0.1:5173',
  'capacitor://localhost',
  'http://localhost',
];

// Helper to resolve env vars with fallback
function getEnv(varName, fallback = null, isCritical = false) {
  const value = process.env[varName];
  if (!value) {
    if (isCritical && process.env.NODE_ENV === 'production') {
      console.warn(`[Config] Critical Warning: ${varName} is not set in production!`);
    }
    return fallback;
  }
  return value;
}

const config = {
  port: Number(getEnv('PORT', DEFAULT_PORT)),
  jwtSecret: getEnv('JWT_SECRET', 'sparkduo_super_secret_jwt_key_2026_dev_prod', true),
  allowedOrigins: getEnv('ALLOWED_ORIGINS')
    ? getEnv('ALLOWED_ORIGINS').split(',').map((s) => s.trim())
    : DEFAULT_ALLOWED_ORIGINS,
  matchmakingServiceUrl: getEnv('MATCHMAKING_SERVICE_URL', 'http://localhost:8001/score'),
};

/**
 * Strict origin validator to prevent CORS bypass attacks (CWE-346)
 */
export function isAllowedOrigin(origin, allowedOrigins = config.allowedOrigins) {
  if (!origin) return true; // Direct same-origin or native/curl non-browser requests
  if (allowedOrigins.includes(origin)) return true;

  try {
    const parsed = new URL(origin);

    // 1. Production domain: enforce HTTPS on sparkduo.in and strict subdomains (*.sparkduo.in)
    const isHttps = parsed.protocol === 'https:';
    const isSparkDuo = parsed.hostname === 'sparkduo.in' || parsed.hostname.endsWith('.sparkduo.in');
    if (isHttps && isSparkDuo) return true;

    // 2. Mobile App (Capacitor Webview)
    if (origin === 'capacitor://localhost' || parsed.protocol === 'capacitor:') return true;

    // 3. Local Development & LAN testing (only allowed in non-production)
    if (process.env.NODE_ENV !== 'production') {
      if (parsed.hostname === 'localhost' || parsed.hostname === '127.0.0.1') return true;
      if (parsed.hostname.startsWith('10.') || parsed.hostname.startsWith('192.168.')) return true;
    }
  } catch {
    return false;
  }

  return false;
}

export default config;
