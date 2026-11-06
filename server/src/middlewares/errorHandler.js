/**
 * Global error handling middleware for Express.
 * Captures thrown errors, logs them via auditLogger, and returns a consistent JSON response.
 */
import { logSecurityEvent } from '../utils/auditLogger.js';
import config from '../config/index.js';

export default function errorHandler(err, req, res, next) {
  // Log the error details
  logSecurityEvent('SERVER_ERROR', {
    message: err.message,
    stack: err.stack,
    path: req.path,
    method: req.method,
    user: req.user ? req.user.id : null,
  });

  const status = err.status || 500;
  const response = {
    error: {
      message: err.message || 'Internal Server Error',
      code: status,
    },
  };
  // In production hide stack traces; in development expose them for fast debugging
  if (config.isDev) {
    response.error.stack = err.stack;
  }
  res.status(status).json(response);
}
