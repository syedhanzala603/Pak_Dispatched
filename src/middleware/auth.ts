import type { NextFunction, Request, Response } from 'express';
import { adminAuth } from '../lib/firebase-admin.ts';
import {
  isLocalAuthToken,
  parseCookies,
  SESSION_COOKIE_NAME,
  verifyLocalAuthToken,
} from '../lib/local-auth.ts';

export interface AuthUserClaims {
  uid: string;
  email?: string;
  name?: string;
  authVia?: 'bearer' | 'cookie';
}

export interface AuthRequest extends Request {
  user?: AuthUserClaims;
}

const MUTATION_METHODS = new Set(['POST', 'PUT', 'PATCH', 'DELETE']);

export function verifyCookieCsrf(req: Request): boolean {
  if (!MUTATION_METHODS.has(req.method.toUpperCase())) {
    return true;
  }
  const requestedWith = String(req.headers['x-requested-with'] || '').trim();
  if (requestedWith.length > 0) {
    return true;
  }
  const expectedHost = String(
    req.headers['x-forwarded-host'] || req.headers.host || ''
  )
    .split(',')[0]
    .trim()
    .toLowerCase();
  const originHeader = String(req.headers.origin || '').trim();
  if (originHeader && expectedHost) {
    try {
      const originHost = new URL(originHeader).host.toLowerCase();
      return originHost === expectedHost;
    } catch {
      return false;
    }
  }
  return false;
}

export const requireAuth = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
) => {
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith('Bearer ')) {
    const token = authHeader.slice('Bearer '.length).trim();
    if (!token) {
      return res.status(401).json({ error: 'Unauthorized: Missing token' });
    }

    if (isLocalAuthToken(token)) {
      const localPayload = verifyLocalAuthToken(token);
      if (!localPayload) {
        return res.status(401).json({ error: 'Unauthorized: Invalid or expired session token' });
      }
      req.user = {
        uid: localPayload.uid,
        email: localPayload.email,
        authVia: 'bearer',
      };
      return next();
    }

    try {
      const decodedToken = await adminAuth.verifyIdToken(token);
      req.user = {
        uid: decodedToken.uid,
        email: decodedToken.email,
        name: typeof decodedToken.name === 'string' ? decodedToken.name : undefined,
        authVia: 'bearer',
      };
      return next();
    } catch (error) {
      console.error('Error verifying Firebase ID token:', error);
      return res.status(401).json({ error: 'Unauthorized: Invalid token' });
    }
  }

  const cookies = parseCookies(req.headers.cookie);
  const cookieToken = cookies[SESSION_COOKIE_NAME];
  if (!cookieToken) {
    return res.status(401).json({ error: 'Unauthorized: Missing session' });
  }

  const cookiePayload = verifyLocalAuthToken(cookieToken);
  if (!cookiePayload) {
    return res.status(401).json({ error: 'Unauthorized: Invalid or expired session' });
  }

  if (!verifyCookieCsrf(req)) {
    return res.status(403).json({ error: 'Forbidden: Cross-site request verification failed' });
  }

  req.user = {
    uid: cookiePayload.uid,
    email: cookiePayload.email,
    authVia: 'cookie',
  };
  return next();
};

