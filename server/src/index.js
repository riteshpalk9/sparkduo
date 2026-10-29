/**
 * SparkDuo Backend API Server
 * Node.js + Express + MongoDB/PostgreSQL Adapters
 */

import http from 'http';
import express from 'express';
import cors from 'cors';
import morgan from 'morgan';
import dotenv from 'dotenv';
import { initExternalDatabase } from './config/db.js';
import { initSocketService } from './services/socketService.js';

import candidatesRouter from './routes/candidates.js';
import duoRouter from './routes/duo.js';
import matchesRouter from './routes/matches.js';
import datesRouter from './routes/dates.js';
import profileRouter from './routes/profile.js';
import authRouter from './routes/auth.js';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 5000;

// Middleware
app.use(cors({
  origin: '*', // Allow frontend dev server
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS']
}));
app.use(express.json());
app.use(morgan('dev'));

// Database Initialization (Mongo / Postgres / Auto Fallback)
initExternalDatabase();

// API Health Check
app.get('/api/health', (req, res) => {
  res.json({
    status: 'online',
    platform: 'SparkDuo Full-Stack API',
    version: '1.0.0',
    timestamp: new Date().toISOString()
  });
});

// Mounted Routes
app.use('/api/auth', authRouter);
app.use('/api/candidates', candidatesRouter);
app.use('/api/duo', duoRouter);
app.use('/api/matches', matchesRouter);
app.use('/api/dates', datesRouter);
app.use('/api/profile', profileRouter);

// Central Error Handler
app.use((err, req, res, next) => {
  console.error('SparkDuo Server Error:', err);
  res.status(500).json({
    error: 'Internal Server Error',
    message: err.message
  });
});

const httpServer = http.createServer(app);
initSocketService(httpServer);

httpServer.listen(PORT, () => {
  console.log(`SparkDuo Backend Server & WebRTC Signaling listening on http://localhost:${PORT}`);
  console.log(`Health check: http://localhost:${PORT}/api/health`);
});
