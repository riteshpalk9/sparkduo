/**
 * SparkDuo Frontend API Service
 * Interacts with the Node.js/Express backend API on http://localhost:5000/api
 */
import logger from '../utils/logger.js';

const isCapacitorEnv = () => typeof window !== 'undefined' && (
  window.Capacitor?.isNativePlatform?.() ||
  window.location.protocol === 'capacitor:' ||
  (window.location.hostname === 'localhost' && !window.location.port)
);

// Dynamically determine the backend API base URL based on platform & environment
const getApiBaseUrl = () => {
  // 1. Running inside native Android / iOS Capacitor APK wrapper
  if (isCapacitorEnv()) {
    // In production, target the live API domain
    if (import.meta.env.VITE_API_URL && import.meta.env.VITE_API_URL.startsWith('http')) {
      return import.meta.env.VITE_API_URL;
    }
    if (import.meta.env.VITE_SOCKET_URL && import.meta.env.VITE_SOCKET_URL.startsWith('https://')) {
      return `${import.meta.env.VITE_SOCKET_URL.replace(/\/$/, '')}/api`;
    }
    // In local development, connect to dev machine over Wi-Fi
    if (import.meta.env.VITE_MOBILE_DEV_URL) {
      return `${import.meta.env.VITE_MOBILE_DEV_URL}/api`;
    }
    return 'http://10.61.164.235:5000/api';
  }

  // 2. Web browser: explicit URL via environment or relative proxy
  if (import.meta.env.VITE_API_URL) {
    return import.meta.env.VITE_API_URL;
  }

  return '/api';
};

const API_BASE_URL = getApiBaseUrl();

let inMemoryAccessToken = typeof window !== 'undefined' ? localStorage.getItem('sparkduo_token') : null;
let inFlightRefreshPromise = null;

export function getAccessToken() {
  return inMemoryAccessToken;
}

export function setAccessToken(token) {
  inMemoryAccessToken = token;
  if (typeof window !== 'undefined') {
    if (token) {
      localStorage.setItem('sparkduo_token', token);
      localStorage.setItem('sparkduo_has_session', '1');
    } else {
      localStorage.removeItem('sparkduo_token');
    }
  }
}

export function clearStoredAuthSession() {
  inMemoryAccessToken = null;
  if (typeof window !== 'undefined') {
    localStorage.removeItem('sparkduo_token');
    localStorage.removeItem('sparkduo_user');
    localStorage.removeItem('sparkduo_has_session');
  }
}

// Whitelist of unauthenticated endpoints that do not require an active session token
const PUBLIC_PREFIXES = [
  '/auth/login',
  '/auth/register',
  '/auth/verify-otp',
  '/auth/resend-otp',
  '/auth/refresh',
  '/auth/forgot-password',
  '/auth/reset-password',
  '/auth/demo-login',
  '/auth/dev/',
  '/health',
  '/dev/',
];

const isPublicEndpoint = (endpoint) => {
  return PUBLIC_PREFIXES.some((prefix) => endpoint.startsWith(prefix));
};

async function request(endpoint, options = {}, isRetry = false) {
  const token = getAccessToken();

  // Zero-Trust Client Guard: If user is not authenticated, prevent unnecessary server round-trips
  if (!token && !isPublicEndpoint(endpoint)) {
    if (endpoint === '/auth/me') {
      return { user: null };
    }
    const err = new Error(`Authentication required for ${endpoint}`);
    err.name = 'AuthRequiredError';
    err.status = 401;
    return Promise.reject(err);
  }

  const authHeaders = token ? { 'Authorization': `Bearer ${token}` } : {};

  const timeoutMs = options.timeout || (endpoint === '/auth/refresh' ? 12000 : 35000);
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), timeoutMs);

  const config = {
    credentials: 'include', // Ensure httpOnly cookies (sparkduo_rt) are always transmitted
    headers: {
      'Content-Type': 'application/json',
      ...authHeaders,
      ...options.headers,
    },
    signal: options.signal || controller.signal,
    ...options,
  };

  try {
    const res = await fetch(`${API_BASE_URL}${endpoint}`, config);
    const contentType = res.headers.get('content-type') || '';

    if (!contentType.includes('application/json')) {
      const errorHtml = await res.text().catch(() => '');
      logger.error(`Non-JSON response from ${API_BASE_URL}${endpoint}:`, errorHtml.slice(0, 150));
      const hint = (isCapacitorEnv() && import.meta.env.DEV)
        ? `Cannot reach backend at ${API_BASE_URL}. Ensure your phone and PC are on the same Wi-Fi.`
        : 'Unable to reach SparkDuo servers right now. Please try again in a moment.';
      throw new Error(hint);
    }

    const data = await res.json();

    // Automatic Silent Refresh Interceptor on 401 Token Expiration
    if (res.status === 401 && !isRetry && !isPublicEndpoint(endpoint) && endpoint !== '/auth/refresh') {
      try {
        const refreshData = await api.refresh();
        if (refreshData?.token) {
          setAccessToken(refreshData.token);
          return request(endpoint, options, true);
        }
      } catch (refreshErr) {
        clearStoredAuthSession();
      }
    }

    if (!res.ok) {
      const error = new Error(data.error || `HTTP error ${res.status}`);
      error.status = res.status;
      error.code = data.code;
      error.data = data;
      throw error;
    }
    return data;
  } catch (err) {
    if (err.name === 'AbortError') {
      const timeoutErr = new Error(`Request to ${endpoint} timed out. Please check backend connectivity.`);
      timeoutErr.name = 'TimeoutError';
      timeoutErr.status = 408;
      logger.error(`API Timeout on ${endpoint}:`, timeoutErr);
      throw timeoutErr;
    }
    // Silent refresh on initial load for guests is expected; suppress noisy error stack
    if (endpoint !== '/auth/refresh' || err.status !== 401) {
      logger.error(`API Error on ${endpoint}:`, err);
    }
    throw err;
  } finally {
    clearTimeout(timeoutId);
  }
}

export const api = {
  // Candidates & Swiping
  getCandidates: () => request('/candidates'),
  recordSwipe: (candidateId, action) => request('/candidates/swipe', {
    method: 'POST',
    body: JSON.stringify({ candidateId, action }),
  }),

  // Duo Drops (N = 2 Intentional Choice)
  getDuoDrop: () => request('/duo/current'),
  selectDuoCandidate: (candidateId) => request('/duo/select', {
    method: 'POST',
    body: JSON.stringify({ candidateId }),
  }),
  getTraitMath: (candidateId) => request(`/duo/math/${candidateId}`),

  // Matches & Chat
  getMatches: () => request('/matches'),
  getChatMessages: (matchId) => request(`/matches/${matchId}/messages`),
  sendMessage: (matchId, text, senderId = null) => {
    let currentUserId = senderId;
    if (!currentUserId) {
      try {
        const u = localStorage.getItem('sparkduo_user');
        if (u) currentUserId = JSON.parse(u)?.id;
      } catch (e) {}
    }
    return request(`/matches/${matchId}/messages`, {
      method: 'POST',
      body: JSON.stringify({ text, senderId: currentUserId }),
    });
  },
  toggleReaction: (matchId, messageId, emoji) => request(`/matches/${matchId}/messages/${messageId}/react`, {
    method: 'POST',
    body: JSON.stringify({ emoji }),
  }),
  sendVoiceNote: (matchId, duration, transcript, senderId = null) => {
    let currentUserId = senderId;
    if (!currentUserId) {
      try {
        const u = localStorage.getItem('sparkduo_user');
        if (u) currentUserId = JSON.parse(u)?.id;
      } catch (e) {}
    }
    return request(`/matches/${matchId}/messages/voice`, {
      method: 'POST',
      body: JSON.stringify({ duration, transcript, senderId: currentUserId }),
    });
  },
  extendMatchExpiry: (matchId) => request(`/matches/${matchId}/extend`, {
    method: 'POST',
  }),

  // Date Activity Consensus & In-Person Scheduling
  getDateActivities: (matchId) => request(`/dates/${matchId}`),
  submitDateRankings: (matchId, rankedActivityIds) => request(`/dates/${matchId}/rank`, {
    method: 'POST',
    body: JSON.stringify({ rankedActivityIds }),
  }),
  getDateVenues: (matchId) => request(`/dates/${matchId}/venues`),
  scheduleDate: (matchId, dateDetails) => request(`/dates/${matchId}/schedule`, {
    method: 'POST',
    body: JSON.stringify(dateDetails),
  }),
  respondToDateInvite: (matchId, action, newTime) => request(`/dates/${matchId}/invite/respond`, {
    method: 'POST',
    body: JSON.stringify({ action, newTime }),
  }),

  // User Profile & Modes
  getProfile: () => request('/profile'),
  updateProfile: (updates) => request('/profile', {
    method: 'PUT',
    body: JSON.stringify(updates),
  }),
  setMode: (mode) => request('/profile/mode', {
    method: 'POST',
    body: JSON.stringify({ mode }),
  }),
  toggleLastActive: (showLastActive) => request('/profile/last-active', {
    method: 'POST',
    body: JSON.stringify({ showLastActive }),
  }),
  submitOnboarding: (data) => request('/profile/onboarding', {
    method: 'POST',
    body: JSON.stringify(data),
  }),

  // Authentication (Dual-Token JWT & OTP)
  login: (email, password) => request('/auth/login', {
    method: 'POST',
    body: JSON.stringify({ email, password }),
  }),
  register: (data) => request('/auth/register', {
    method: 'POST',
    body: JSON.stringify(data),
  }),
  verifyOtp: (email, otp) => request('/auth/verify-otp', {
    method: 'POST',
    body: JSON.stringify({ email, otp }),
  }),
  resendOtp: (email) => request('/auth/resend-otp', {
    method: 'POST',
    body: JSON.stringify({ email }),
  }),
  forgotPassword: (email) => request('/auth/forgot-password', {
    method: 'POST',
    body: JSON.stringify({ email }),
  }),
  resetPassword: (payload) => request('/auth/reset-password', {
    method: 'POST',
    body: JSON.stringify(payload),
  }),
  refresh: () => {
    if (inFlightRefreshPromise) {
      return inFlightRefreshPromise;
    }
    inFlightRefreshPromise = request('/auth/refresh', {
      method: 'POST',
    }, true)
      .then((data) => {
        if (data?.token) {
          setAccessToken(data.token);
        }
        return data;
      })
      .finally(() => {
        inFlightRefreshPromise = null;
      });
    return inFlightRefreshPromise;
  },
  getSessions: () => request('/auth/sessions'),
  logoutAll: () => request('/auth/logout-all', {
    method: 'POST',
  }),
  getDevOtp: (email) => request(`/auth/dev/otp/${encodeURIComponent(email)}`),
  demoLogin: () => request('/auth/demo-login', {
    method: 'POST',
  }),
  getMe: () => request('/auth/me'),
  logout: () => {
    try {
      clearStoredAuthSession();
    } catch (e) {}
    return request('/auth/logout', { method: 'POST' }).catch(() => ({}));
  },
};
