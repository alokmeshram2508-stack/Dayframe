const API_BASE = (import.meta.env.VITE_API_URL || '/api').trim().replace(/\/+$/, '') || '/api';

const TOKEN_STORAGE_KEY = 'dayframe_auth_token';
const LAST_EMAIL_STORAGE_KEY = 'dayframe_last_email';

const safeStorage = () => {
  try {
    if (typeof window !== 'undefined' && window.localStorage && typeof window.localStorage.getItem === 'function') {
      return window.localStorage;
    }
  } catch {
    return null;
  }
  return null;
};

export const getStoredToken = () => safeStorage()?.getItem(TOKEN_STORAGE_KEY) || null;

export const setStoredToken = (token) => {
  const storage = safeStorage();
  if (!storage) return;
  if (token) {
    storage.setItem(TOKEN_STORAGE_KEY, token);
  } else {
    storage.removeItem(TOKEN_STORAGE_KEY);
  }
};

export const getStoredEmail = () => safeStorage()?.getItem(LAST_EMAIL_STORAGE_KEY) || '';

export const setStoredEmail = (email) => {
  const storage = safeStorage();
  if (!storage) return;
  if (email) {
    storage.setItem(LAST_EMAIL_STORAGE_KEY, email);
  }
};

export class ApiError extends Error {
  constructor(message, status, code, details) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

let onUnauthorizedCallback = null;

export const registerUnauthorizedHandler = (handler) => {
  onUnauthorizedCallback = handler;
};

/**
 * Thin fetch wrapper handling auth headers, JSON parsing, and standardized errors.
 */
export const apiRequest = async (path, options = {}) => {
  const token = getStoredToken();
  const headers = {
    'Content-Type': 'application/json',
    ...(options.headers || {}),
  };

  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const response = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers,
  });

  const payload = await response.json().catch(() => null);

  if (!response.ok) {
    if (response.status === 401 && onUnauthorizedCallback && !path.startsWith('/auth/login')) {
      onUnauthorizedCallback();
    }
    const message = payload?.error?.message || `Request failed (${response.status})`;
    const code = payload?.error?.code || 'REQUEST_FAILED';
    const details = payload?.error?.details;
    throw new ApiError(message, response.status, code, details);
  }

  return payload?.data;
};
