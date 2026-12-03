import { auth } from './firebase.ts';

const LOCAL_TOKEN_STORAGE_KEY = 'pd_local_session_token';

function readStoredToken(): string | null {
  try {
    if (typeof window !== 'undefined' && window.sessionStorage) {
      return window.sessionStorage.getItem(LOCAL_TOKEN_STORAGE_KEY);
    }
  } catch {
    // Ignore storage access errors in restricted mobile webviews
  }
  return null;
}

let localSessionToken: string | null = readStoredToken();

export function setSessionToken(token: string | null) {
  localSessionToken = token;
  try {
    if (typeof window !== 'undefined' && window.sessionStorage) {
      if (token) {
        window.sessionStorage.setItem(LOCAL_TOKEN_STORAGE_KEY, token);
      } else {
        window.sessionStorage.removeItem(LOCAL_TOKEN_STORAGE_KEY);
      }
    }
  } catch {
    // Ignore storage access errors
  }
}

export function getSessionToken(): string | null {
  if (!localSessionToken) {
    localSessionToken = readStoredToken();
  }
  return localSessionToken;
}

export async function apiFetch(path: string, options: RequestInit = {}) {
  const headers = new Headers(options.headers || {});
  if (!headers.has('Content-Type') && options.body) {
    headers.set('Content-Type', 'application/json');
  }

  const currentUser = auth.currentUser;
  const activeLocalToken = getSessionToken();
  if (currentUser) {
    const token = await currentUser.getIdToken();
    headers.set('Authorization', `Bearer ${token}`);
  } else if (activeLocalToken) {
    headers.set('Authorization', `Bearer ${activeLocalToken}`);
  }

  const response = await fetch(path, {
    ...options,
    headers,
  });

  const contentType = response.headers.get('content-type') || '';
  const data = contentType.includes('application/json')
    ? await response.json().catch(() => ({}))
    : null;

  if (!response.ok) {
    let message =
      (data && typeof data.error === 'string' && data.error) ||
      `Request failed (${response.status})`;
    if (response.status === 405 && !data) {
      message =
        'Backend API unavailable on this URL (HTTP 405). Static hosting (such as a static Vercel build) or an unauthenticated preview proxy cannot process login requests. Please open the live full-stack App URL.';
    }
    const err = new Error(message) as Error & { code?: string; status?: number };
    if (data && typeof data.code === 'string') {
      err.code = data.code;
    }
    err.status = response.status;
    throw err;
  }

  return data;
}
