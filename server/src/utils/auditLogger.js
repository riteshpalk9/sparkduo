/**
 * SparkDuo Security Audit Logger
 * Provides structured JSON logging for security-sensitive events:
 * - Authentication attempts (success, failure, lockout)
 * - Authorization failures (IDOR / BOLA attempts)
 * - Session token invalidations
 */

export function logSecurityEvent(eventType, metadata = {}) {
  const entry = {
    timestamp: new Date().toISOString(),
    event: eventType,
    ...metadata
  };

  // Structured logging for SIEM and log monitoring
  console.log(`[SECURITY_AUDIT] ${JSON.stringify(entry)}`);
}

