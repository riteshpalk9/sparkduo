/**
 * SparkDuo Frontend API Service
 * Interacts with the Node.js/Express backend API on http://localhost:5000/api
 */

// Dynamically determine the backend API base URL
const getApiBaseUrl = () => {
  // 1. Explicit production/staging URL via environment variable
  if (import.meta.env.VITE_API_URL) {
    return import.meta.env.VITE_API_URL;
  }

  // 2. Running inside native Android / iOS Capacitor APK wrapper
  const isCapacitor = typeof window !== 'undefined' && (
    window.Capacitor?.isNativePlatform?.() ||
    window.location.protocol === 'capacitor:' ||
    (window.location.hostname === 'localhost' && !window.location.port)
  );

  if (isCapacitor) {
    // When inside phone app, connect directly to PC backend over local network
    return 'http://10.61.164.235:5000/api';
  }

  // 3. Web browser (proxied by Vite or relative domain)
  return '/api';
};

const API_BASE_URL = getApiBaseUrl();

async function request(endpoint, options = {}) {
  const token = typeof window !== 'undefined' ? localStorage.getItem('sparkduo_token') : null;
  const authHeaders = token ? { 'Authorization': `Bearer ${token}` } : {};

  const config = {
    headers: {
      'Content-Type': 'application/json',
      ...authHeaders,
      ...options.headers,
    },
    ...options,
  };

  try {
    const res = await fetch(`${API_BASE_URL}${endpoint}`, config);
    const contentType = res.headers.get('content-type') || '';

    if (!contentType.includes('application/json')) {
      const errorHtml = await res.text().catch(() => '');
      console.error(`Non-JSON response from ${API_BASE_URL}${endpoint}:`, errorHtml.slice(0, 150));
      throw new Error(`Cannot reach backend at ${API_BASE_URL}. Ensure your phone and PC are on the same Wi-Fi.`);
    }

    const data = await res.json();
    if (!res.ok) {
      throw new Error(data.error || `HTTP error ${res.status}`);
    }
    return data;
  } catch (err) {
    console.error(`API Error on ${endpoint}:`, err);
    throw err;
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

  // Authentication (JWT)
  login: (email, password) => request('/auth/login', {
    method: 'POST',
    body: JSON.stringify({ email, password }),
  }),
  register: (data) => request('/auth/register', {
    method: 'POST',
    body: JSON.stringify(data),
  }),
  demoLogin: () => request('/auth/demo-login', {
    method: 'POST',
  }),
  getMe: () => request('/auth/me'),
  logout: () => {
    try {
      localStorage.removeItem('sparkduo_token');
    } catch (e) {}
    return request('/auth/logout', { method: 'POST' }).catch(() => ({}));
  },
};
