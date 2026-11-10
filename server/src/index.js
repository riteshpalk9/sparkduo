/**
 * SparkDuo Backend API Server
 * Node.js + Express + MongoDB/PostgreSQL Adapters
 */

import http from 'http';
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import path from 'path';
import { fileURLToPath } from 'url';
import swaggerUi from 'swagger-ui-express';
import swaggerJsdoc from 'swagger-jsdoc';
import rateLimit from 'express-rate-limit';
import cookieParser from 'cookie-parser';
import { initExternalDatabase } from './config/db.js';
import { initSocketService } from './services/socketService.js';
import config, { isAllowedOrigin } from './config/index.js';

import candidatesRouter from './routes/candidates.js';
import duoRouter from './routes/duo.js';
import matchesRouter from './routes/matches.js';
import datesRouter from './routes/dates.js';
import profileRouter from './routes/profile.js';
import authRouter from './routes/auth.js';
import devRouter from './routes/dev.js';
import errorHandler from './middlewares/errorHandler.js';

const app = express();
const PORT = config.port;

// Trust first reverse proxy (Render, Vercel, Cloudflare) for accurate client IP & rate limiting
app.set('trust proxy', 1);

// Security Headers
app.use(helmet({
  contentSecurityPolicy: false, // Ensure dev server & inline assets remain unblocked
  crossOriginEmbedderPolicy: false,
}));

// CORS Configuration: strictly allow production domains (*.sparkduo.in), official origins & local dev/mobile
app.use(cors({
  origin: (origin, callback) => {
    if (isAllowedOrigin(origin)) {
      return callback(null, true);
    }
    // Deny unauthorized cross-origin requests cleanly without 500 error
    callback(null, false);
  },
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
}));

app.use(express.json({ limit: '500kb' }));
app.use(cookieParser(config.cookieSecret || 'sparkduo_cookie_secret_dev_2026'));

// Logging configuration based on environment
if (config.isDev && config.enableConsoleLogger) {
  app.use(morgan('dev'));
} else {
  app.use(morgan('combined', {
    skip: (req, res) => res.statusCode < 400 && req.path === '/api/health',
  }));
}

// Global API rate limiter
const globalApiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: config.isDev ? 2000 : 500, // Relaxed limits in local development
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many requests from this IP, please try again later.' },
});
app.use('/api', globalApiLimiter);

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Swagger UI documentation (enabled in development or if explicitly enabled)
if (config.enableSwagger) {
  const swaggerOptions = {
    definition: {
      openapi: '3.0.0',
      info: {
        title: 'SparkDuo API',
        version: '1.0.0',
        description: 'SparkDuo Backend API — Auto-generated OpenAPI Specification',
      },
      servers: [
        {
          url: `http://localhost:${PORT}`,
          description: `${config.env.toUpperCase()} server`,
        },
      ],
      components: {
        securitySchemes: {
          bearerAuth: {
            type: 'http',
            scheme: 'bearer',
            bearerFormat: 'JWT',
          },
        },
      },
    },
    apis: [path.join(__dirname, 'routes', '*.js').replace(/\\/g, '/')],
  };
  const swaggerSpec = swaggerJsdoc(swaggerOptions);
  app.use('/api/docs', swaggerUi.serve, swaggerUi.setup(swaggerSpec));
}

// Database Initialization
initExternalDatabase();

// Root & API Health Checks (guarantees Render/Cloud platform health checks always succeed)
app.get('/', (req, res) => {
  res.status(200).json({
    status: 'online',
    platform: 'SparkDuo Full-Stack API',
    version: '1.0.0',
    environment: config.env,
    timestamp: new Date().toISOString(),
  });
});

app.get('/health', (req, res) => {
  res.status(200).json({
    status: 'online',
    platform: 'SparkDuo Full-Stack API',
    version: '1.0.0',
    environment: config.env,
    timestamp: new Date().toISOString(),
  });
});

app.get('/api/health', (req, res) => {
  res.status(200).json({
    status: 'online',
    platform: 'SparkDuo Full-Stack API',
    version: '1.0.0',
    environment: config.env,
    timestamp: new Date().toISOString(),
  });
});

// Mounted Routes
app.use('/api/auth', authRouter);
app.use('/api/candidates', candidatesRouter);
app.use('/api/duo', duoRouter);
app.use('/api/matches', matchesRouter);
app.use('/api/dates', datesRouter);
app.use('/api/profile', profileRouter);

// Developer diagnostic routes (only active in development when enabled)
if (config.enableDevRoutes) {
  app.use('/api/dev', devRouter);
}

// Central error handling
app.use(errorHandler);

// Start server
const httpServer = http.createServer(app);
initSocketService(httpServer);
httpServer.listen(PORT, () => {
  if (config.isDev) {
    console.log(`
╔══════════════════════════════════════════════════════════════════╗
║                 SPARKDUO API SERVER [DEVELOPMENT]                ║
╠══════════════════════════════════════════════════════════════════╣
║  • Mode:            DEVELOPMENT                                  ║
║  • Local API:       http://localhost:${PORT}                     ║
║  • Health Check:    http://localhost:${PORT}/api/health          ║
║  • Swagger UI:      http://localhost:${PORT}/api/docs            ║
║  • Dev Diagnostics: http://localhost:${PORT}/api/dev/status      ║
║  • Dev Token Mint:  http://localhost:${PORT}/api/dev/token       ║
║  • Test Account:    john.doe@sparkduo.app (Password: Demo@123)   ║
╚══════════════════════════════════════════════════════════════════╝`);
  } else {
    console.log(`[SparkDuo API] Server listening on port ${PORT} [PRODUCTION MODE]`);
  }
});
