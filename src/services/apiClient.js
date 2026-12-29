// REST API client configured for Node.js + Express + PostgreSQL backend.
// Set VITE_API_BASE_URL in .env (defaults to /api via Vite dev proxy).

const API_BASE_URL =
  (typeof import.meta !== 'undefined' && import.meta.env?.VITE_API_BASE_URL) || '/api';

const CART_SESSION_KEY = 'weavenest_cart_session_v1';

export function getCartSessionId() {
  try {
    let sessionId = window.localStorage.getItem(CART_SESSION_KEY);
    if (!sessionId) {
      sessionId =
        typeof crypto !== 'undefined' && crypto.randomUUID
          ? crypto.randomUUID()
          : `wn-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
    }
    window.localStorage.setItem(CART_SESSION_KEY, sessionId);
    return sessionId;
  } catch {
    return 'wn-guest-session';
  }
}

export function resolveMediaUrl(url) {
  if (!url || typeof url !== 'string') return '';
  const trimmed = url.trim();
  const localUploadMatch = trimmed.match(/^https?:\/\/(?:localhost|127\.0\.0\.1)(?::\d+)?(\/uploads\/.+)$/i);
  if (localUploadMatch) {
    return localUploadMatch[1];
  }
  if (/^(https?:|data:|blob:)/i.test(trimmed)) return trimmed;
  if (trimmed.startsWith('/') && /^https?:\/\//i.test(API_BASE_URL)) {
    const origin = new URL(API_BASE_URL).origin;
    return `${origin}${trimmed}`;
  }
  return trimmed;
}

export async function apiRequest(endpoint, options = {}) {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 15000);

  try {
    const token =
      window.localStorage.getItem('weavenest_token_v1') ||
      window.localStorage.getItem('token');

    const authHeaders = token ? { Authorization: `Bearer ${token}` } : {};
    const sessionHeaders = { 'x-cart-session': getCartSessionId() };
    const isFormData = typeof FormData !== 'undefined' && options.body instanceof FormData;

    const response = await fetch(`${API_BASE_URL}${endpoint}`, {
      ...options,
      headers: {
        ...(isFormData ? {} : { 'Content-Type': 'application/json' }),
        ...authHeaders,
        ...sessionHeaders,
        ...(options.headers || {}),
      },
      signal: controller.signal,
    });

    const data = await response.json().catch(() => null);

    if (!response.ok) {
      const errorMsg = data?.message || data?.error || `HTTP ${response.status}`;
      const err = new Error(errorMsg);
      err.status = response.status;
      err.data = data;
      throw err;
    }

    return data;
  } finally {
    clearTimeout(timeout);
  }
}

export async function uploadImageFile(file) {
  const formData = new FormData();
  formData.append('image', file);
  try {
    const res = await apiRequest('/upload', {
      method: 'POST',
      body: formData,
    });
    return res?.data?.url || res?.url || res?.imageUrl || '';
  } catch (err) {
    const msg = String(err?.message || '');
    if (/413|too large|entity too large|limit/i.test(msg)) {
      throw new Error('File is too large to upload. Please choose a smaller file (max 5MB for images / 25MB for videos).');
    }
    throw err;
  }
}
