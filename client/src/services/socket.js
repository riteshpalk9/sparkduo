import { io } from 'socket.io-client';
import logger from '../utils/logger.js';

let socket = null;

export function getSocketServerUrl() {
  const isCapacitor = typeof window !== 'undefined' && (
    window.Capacitor?.isNativePlatform?.() ||
    window.location.protocol === 'capacitor:' ||
    (window.location.hostname === 'localhost' && !window.location.port)
  );

  // 1. Mobile Capacitor environment
  if (isCapacitor) {
    if (import.meta.env.VITE_SOCKET_URL && import.meta.env.VITE_SOCKET_URL.startsWith('https://')) {
      return import.meta.env.VITE_SOCKET_URL;
    }
    if (import.meta.env.VITE_MOBILE_DEV_URL) {
      return import.meta.env.VITE_MOBILE_DEV_URL;
    }
    return 'http://10.61.164.235:5000';
  }

  // 2. Web browser environment
  if (import.meta.env.VITE_SOCKET_URL) {
    return import.meta.env.VITE_SOCKET_URL;
  }

  if (import.meta.env.VITE_API_URL && import.meta.env.VITE_API_URL.startsWith('http')) {
    return import.meta.env.VITE_API_URL.replace(/\/api\/?$/, '');
  }

  // Web browser development or production
  if (typeof window !== 'undefined' && window.location.port === '5173') {
    return 'http://localhost:5000';
  }

  return typeof window !== 'undefined' ? window.location.origin : 'http://localhost:5000';
}

// Safe no-op stub for unauthenticated guests to eliminate unwanted network connections
const DUMMY_SOCKET = {
  connected: false,
  on: () => DUMMY_SOCKET,
  off: () => DUMMY_SOCKET,
  emit: () => DUMMY_SOCKET,
  once: () => DUMMY_SOCKET,
  disconnect: () => {},
};

export function initSocket() {
  const token = typeof window !== 'undefined' ? localStorage.getItem('sparkduo_token') : null;
  if (!token) {
    return DUMMY_SOCKET;
  }

  if (socket && socket.connected) return socket;

  const url = getSocketServerUrl();

  socket = io(url, {
    auth: { token },
    query: { token },
    transports: ['websocket', 'polling'],
    reconnection: true,
    reconnectionAttempts: 10,
    reconnectionDelay: 1000,
  });

  socket.on('connect', () => {
    logger.info('Connected to SparkDuo Signaling Server:', socket.id);
  });

  socket.on('disconnect', (reason) => {
    logger.info('Disconnected from Signaling Server:', reason);
  });

  return socket;
}

export function getSocket() {
  const token = typeof window !== 'undefined' ? localStorage.getItem('sparkduo_token') : null;
  if (!token) {
    return DUMMY_SOCKET;
  }
  if (!socket) {
    return initSocket();
  }
  return socket;
}

export function disconnectSocket() {
  if (socket) {
    socket.disconnect();
    socket = null;
  }
}

