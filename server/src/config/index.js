// Centralized configuration loader for SparkDuo backend
import dotenv from 'dotenv';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const serverDir = path.resolve(__dirname, '../../');
const rootDir = path.resolve(__dirname, '../../../');

// 1. Resolve and normalize NODE_ENV ('development' vs 'production')
const rawEnv = (process.env.NODE_ENV || 'development').trim().toLowerCase();
const isProduction = rawEnv === 'production' || rawEnv === 'prod';
const nodeEnv = isProduction ? 'production' : 'development';
process.env.NODE_ENV = nodeEnv;

// 2. Selectively load environment files based on NODE_ENV
const envFilesToLoad = isProduction
  ? [
      path.join(serverDir, '.env.production'),
      path.join(rootDir, '.env.production'),
      path.join(serverDir, '.env'),
      path.join(rootDir, '.env'),
    ]
  : [
      path.join(serverDir, '.env.development.local'),
      path.join(serverDir, '.env.development'),
      path.join(rootDir, '.env.development'),
      path.join(serverDir, '.env.local'),
      path.join(serverDir, '.env'),
      path.join(rootDir, '.env'),
    ];

// Load base .env first (where user puts local credentials)
const baseEnvPath = path.join(serverDir, '.env');
if (fs.existsSync(baseEnvPath)) {
  dotenv.config({ path: baseEnvPath });
}
const rootBaseEnvPath = path.join(rootDir, '.env');
if (fs.existsSync(rootBaseEnvPath)) {
  dotenv.config({ path: rootBaseEnvPath });
}

for (const envPath of envFilesToLoad) {
  if (fs.existsSync(envPath) && envPath !== baseEnvPath && envPath !== rootBaseEnvPath) {
    dotenv.config({ path: envPath, override: false });
    break; // Priority order: stop at first matching environment file
  }
}

const DEFAULT_PORT = 5000;
const DEV_DEFAULT_ORIGINS = [
  'http://localhost:5173',
  'http://127.0.0.1:5173',
  'http://localhost:5000',
  'http://127.0.0.1:5000',
  'capacitor://localhost',
  'http://localhost',
];

const PROD_DEFAULT_ORIGINS = [
  'https://sparkduo.in',
  'https://www.sparkduo.in',
  'capacitor://localhost',
];

// Helper to resolve env vars with fallback
function getEnv(varName, fallback = null, isCritical = false) {
  const value = process.env[varName];
  if (!value) {
    if (isCritical && isProduction) {
      console.warn(`[Config] ⚠️ Critical Security Warning: ${varName} is not set in production!`);
    }
    return fallback;
  }
  return value;
}

const config = {
  env: nodeEnv,
  isDev: !isProduction,
  isProd: isProduction,
  port: Number(getEnv('PORT', DEFAULT_PORT)),
  dbType: getEnv('DB_TYPE', isProduction ? 'mongo' : 'memory'),
  mongodbUri: getEnv('MONGODB_URI', null),
  databaseUrl: getEnv('DATABASE_URL', null),
  jwtSecret: getEnv(
    'JWT_SECRET',
    isProduction ? null : 'sparkduo_dev_secret_key_2026_local_auth_test_only',
    true
  ),
  jwtAccessSecret: getEnv(
    'JWT_ACCESS_SECRET',
    getEnv('JWT_SECRET', isProduction ? null : 'sparkduo_dev_access_secret_key_2026_test_only')
  ),
  jwtRefreshSecret: getEnv(
    'JWT_REFRESH_SECRET',
    isProduction ? null : 'sparkduo_dev_refresh_secret_key_2026_test_only'
  ),
  cookieSecret: getEnv('COOKIE_SECRET', 'sparkduo_cookie_secret_dev_2026'),
  brevoApiKey: getEnv('BREVO_API_KEY', null),
  gmailUser: getEnv('GMAIL_USER', getEnv('SMTP_USER', null)),
  gmailAppPassword: getEnv('GMAIL_APP_PASSWORD', getEnv('SMTP_PASS', null))
    ? getEnv('GMAIL_APP_PASSWORD', getEnv('SMTP_PASS', null)).replace(/\s+/g, '')
    : null,
  emailFrom: getEnv('EMAIL_FROM', 'SparkDuo <hello.sparkduo@gmail.com>'),
  disableEmailDelivery: getEnv('DISABLE_EMAIL_DELIVERY', 'false') === 'true',
  jwtExpiresIn: getEnv('JWT_EXPIRES_IN', '15m'),
  jwtRefreshExpiresIn: getEnv('JWT_REFRESH_EXPIRES_IN', '7d'),
  allowedOrigins: getEnv('ALLOWED_ORIGINS')
    ? getEnv('ALLOWED_ORIGINS').split(',').map((s) => s.trim())
    : (isProduction ? PROD_DEFAULT_ORIGINS : DEV_DEFAULT_ORIGINS),
  matchmakingServiceUrl: getEnv('MATCHMAKING_SERVICE_URL', 'http://localhost:8001/score'),
  logLevel: getEnv('LOG_LEVEL', isProduction ? 'info' : 'debug'),
  enableConsoleLogger: getEnv('ENABLE_CONSOLE_LOGGER', isProduction ? 'false' : 'true') === 'true',
  enableSwagger: getEnv('ENABLE_SWAGGER', isProduction ? 'false' : 'true') === 'true',
  enableDevRoutes: getEnv('ENABLE_DEV_ROUTES', isProduction ? 'false' : 'true') === 'true',
  allowDemoLogin: getEnv('ALLOW_DEMO_LOGIN', isProduction ? 'false' : 'true') === 'true',
};

// Synchronize resolved config back to process.env for third-party libraries
if (config.jwtSecret && !process.env.JWT_SECRET) {
  process.env.JWT_SECRET = config.jwtSecret;
}

// Fail-fast security assertions in production
if (isProduction) {
  const INSECURE_KEYS = [
    'sparkduo_super_secret_jwt_key_2026_dev_prod',
    'sparkduo_dev_secret_key_2026_local_auth_test_only',
    'sparkduo_development_fallback_secret_key_2026',
    'your_jwt_secret_key_here',
    'REPLACE_WITH_PRODUCTION_JWT_SECRET_MIN_64_CHARACTERS_HIGH_ENTROPY_KEY',
  ];
  if (!config.jwtSecret || INSECURE_KEYS.includes(config.jwtSecret) || config.jwtSecret.length < 32) {
    console.error('🚨 [Security Alert] FATAL: Production requires a secure JWT_SECRET with at least 32 characters!');
    if (process.env.STRICT_PROD_START === 'true') {
      process.exit(1);
    }
  }
}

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
    if (config.isDev) {
      if (parsed.hostname === 'localhost' || parsed.hostname === '127.0.0.1') return true;
      if (parsed.hostname.startsWith('10.') || parsed.hostname.startsWith('192.168.')) return true;
    }
  } catch {
    return false;
  }

  return false;
}

export default config;
