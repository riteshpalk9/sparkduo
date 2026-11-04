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
import { initExternalDatabase } from './config/db.js';
import { initSocketService } from './services/socketService.js';
import config from './config/index.js';

import candidatesRouter from './routes/candidates.js';
import duoRouter from './routes/duo.js';
import matchesRouter from './routes/matches.js';
import datesRouter from './routes/dates.js';
import profileRouter from './routes/profile.js';
import authRouter from './routes/auth.js';
import errorHandler from './middlewares/errorHandler.js';

const app = express();
const PORT = config.port;

// Security Headers
app.use(helmet({
  contentSecurityPolicy: false, // Ensure dev server & inline assets remain unblocked
  crossOriginEmbedderPolicy: false,
}));

// CORS Configuration with local dev, LAN testing & mobile origin support
const allowedOrigins = config.allowedOrigins;
app.use(cors({
  origin: (origin, callback) => {
    if (!origin || allowedOrigins.includes(origin) || origin.startsWith('http://localhost:') || origin.startsWith('http://127.0.0.1:') || origin.startsWith('capacitor://') || origin.startsWith('http://10.') || origin.startsWith('http://192.168.')) {
      return callback(null, true);
    }
    callback(new Error('Blocked by CORS policy'));
  },
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
}));

app.use(express.json({ limit: '500kb' }));
app.use(morgan('dev'));

// Global API rate limiter
const globalApiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 500,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many requests from this IP, please try again later.' },
});
app.use('/api', globalApiLimiter);

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Swagger UI documentation - generate spec from JSDoc comments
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
        description: 'Development server',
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

// Database Initialization
initExternalDatabase();

// API Health Check
app.get('/api/health', (req, res) => {
  res.json({
    status: 'online',
    platform: 'SparkDuo Full-Stack API',
    version: '1.0.0',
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

// Central error handling
app.use(errorHandler);

// Start server
const httpServer = http.createServer(app);
initSocketService(httpServer);
httpServer.listen(PORT, () => {
  console.log(`SparkDuo Backend Server & WebRTC Signaling listening on http://localhost:${PORT}`);
  console.log(`Health check: http://localhost:${PORT}/api/health`);
});
