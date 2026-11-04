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

export default config;
