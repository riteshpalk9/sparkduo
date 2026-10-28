/**
 * SparkDuo Frontend API Service
 * Interacts with the Node.js/Express backend API on http://localhost:5000/api
 */

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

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
    if (!res.ok) {
      const errorData = await res.json().catch(() => ({}));
      throw new Error(errorData.error || `HTTP error ${res.status}`);
    }
    return await res.json();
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
  sendMessage: (matchId, text) => request(`/matches/${matchId}/messages`, {
    method: 'POST',
    body: JSON.stringify({ text }),
  }),
  toggleReaction: (matchId, messageId, emoji) => request(`/matches/${matchId}/messages/${messageId}/react`, {
    method: 'POST',
    body: JSON.stringify({ emoji }),
  }),
  sendVoiceNote: (matchId, duration, transcript) => request(`/matches/${matchId}/messages/voice`, {
    method: 'POST',
    body: JSON.stringify({ duration, transcript }),
  }),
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
