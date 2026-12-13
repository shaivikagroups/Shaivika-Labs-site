// Strip a trailing slash so the paths below never become //auth/...
export const API_URL = (
  process.env.NEXT_PUBLIC_API_URL || 'http://127.0.0.1:4100/api'
).replace(/\/$/, '');

export class ApiError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

export function getToken() {
  if (typeof window === 'undefined') return null;
  return window.localStorage.getItem('shaivika_token');
}

export function setSession(token, user) {
  if (typeof window === 'undefined') return;
  if (token) window.localStorage.setItem('shaivika_token', token);
  if (user) window.localStorage.setItem('shaivika_user', JSON.stringify(user));
}

export function clearSession() {
  if (typeof window === 'undefined') return;
  window.localStorage.removeItem('shaivika_token');
  window.localStorage.removeItem('shaivika_user');
}

export function readUser() {
  if (typeof window === 'undefined') return null;
  try {
    return JSON.parse(window.localStorage.getItem('shaivika_user') || 'null');
  } catch {
    return null;
  }
}

export async function api(path, { method = 'GET', body, auth = true, form } = {}) {
  const headers = {};
  if (auth) {
    const token = getToken();
    if (token) headers.Authorization = `Bearer ${token}`;
  }
  let payload;
  if (form) {
    payload = form;
  } else if (body !== undefined) {
    headers['Content-Type'] = 'application/json';
    payload = JSON.stringify(body);
  }

  let res;
  try {
    res = await fetch(`${API_URL}${path}`, { method, headers, body: payload, cache: 'no-store' });
  } catch {
    throw new ApiError(0, 'Cannot reach the API. Is the server running?');
  }

  const text = await res.text();
  const data = text ? JSON.parse(text) : {};
  if (!res.ok) {
    throw new ApiError(res.status, data.error || 'Something went wrong.');
  }
  return data;
}

// Fetch that never throws. Used by public pages so they render without the API.
export async function safeGet(path) {
  try {
    const res = await fetch(`${API_URL}${path}`, { cache: 'no-store' });
    if (!res.ok) return null;
    return await res.json();
  } catch {
    return null;
  }
}
