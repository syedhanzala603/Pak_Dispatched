import { auth } from './firebase.ts';

let localSessionToken: string | null = null;

export function setSessionToken(token: string | null) {
  localSessionToken = token;
}

export function getSessionToken(): string | null {
  return localSessionToken;
}

export async function apiFetch(path: string, options: RequestInit = {}) {
  const headers = new Headers(options.headers || {});
  if (!headers.has('Content-Type') && options.body) {
    headers.set('Content-Type', 'application/json');
  }
  if (!headers.has('X-Requested-With')) {
    headers.set('X-Requested-With', 'PakDispatched');
  }

  const currentUser = auth.currentUser;
  if (currentUser) {
    const token = await currentUser.getIdToken();
    headers.set('Authorization', `Bearer ${token}`);
  } else if (localSessionToken) {
    headers.set('Authorization', `Bearer ${localSessionToken}`);
  }

  const response = await fetch(path, {
    ...options,
    credentials: 'include',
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
