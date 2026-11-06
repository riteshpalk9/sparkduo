/**
 * SparkDuo Environment-Aware Client Logger
 * Silences debug/verbose logs in production to safeguard sensitive user data.
 */

const isDebug = import.meta.env.VITE_ENABLE_DEBUG_LOGS === 'true' || import.meta.env.DEV;

export const logger = {
  debug(...args) {
    if (isDebug) {
      console.debug('%c[SparkDuo Debug]', 'color: #9C27B0;', ...args);
    }
  },
  info(...args) {
    if (isDebug) {
      console.info('%c[SparkDuo Info]', 'color: #2196F3;', ...args);
    }
  },
  warn(...args) {
    console.warn('%c[SparkDuo Warning]', 'color: #FF9800; font-weight: bold;', ...args);
  },
  error(...args) {
    console.error('%c[SparkDuo Error]', 'color: #F44336; font-weight: bold;', ...args);
  },
};

export default logger;

