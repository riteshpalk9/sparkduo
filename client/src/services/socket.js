import { io } from 'socket.io-client';

let socket = null;

export function getSocketServerUrl() {
  if (import.meta.env.VITE_API_URL) {
    return import.meta.env.VITE_API_URL.replace('/api', '');
  }

  const isCapacitor = typeof window !== 'undefined' && (
    window.Capacitor?.isNativePlatform?.() ||
    window.location.protocol === 'capacitor:' ||
    (window.location.hostname === 'localhost' && !window.location.port)
  );

  if (isCapacitor) {
    return 'http://10.61.164.235:5000';
  }

  // Web browser development or production
  if (typeof window !== 'undefined' && window.location.port === '5173') {
    return 'http://localhost:5000';
  }

  return typeof window !== 'undefined' ? window.location.origin : 'http://localhost:5000';
}

export function initSocket() {
  if (socket && socket.connected) return socket;

  const url = getSocketServerUrl();
  const token = typeof window !== 'undefined' ? localStorage.getItem('sparkduo_token') : null;

  socket = io(url, {
    auth: { token },
    query: { token },
    transports: ['websocket', 'polling'],
    reconnection: true,
    reconnectionAttempts: 10,
    reconnectionDelay: 1000,
  });

  socket.on('connect', () => {
    console.log('[Socket] Connected to SparkDuo Signaling Server:', socket.id);
  });

  socket.on('disconnect', (reason) => {
    console.log('[Socket] Disconnected from Signaling Server:', reason);
  });

  return socket;
}

export function getSocket() {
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

