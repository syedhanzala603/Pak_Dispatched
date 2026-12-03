import type { NextFunction, Request, Response } from 'express';
import { adminAuth } from '../lib/firebase-admin.ts';
import { isLocalAuthToken, verifyLocalAuthToken } from '../lib/local-auth.ts';

export interface AuthUserClaims {
  uid: string;
  email?: string;
  name?: string;
}

export interface AuthRequest extends Request {
  user?: AuthUserClaims;
}

export const requireAuth = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
) => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'Unauthorized: Missing token' });
  }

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
    };
    return next();
  }

  try {
    const decodedToken = await adminAuth.verifyIdToken(token);
    req.user = {
      uid: decodedToken.uid,
      email: decodedToken.email,
      name: typeof decodedToken.name === 'string' ? decodedToken.name : undefined,
    };
    next();
  } catch (error) {
    console.error('Error verifying Firebase ID token:', error);
    return res.status(401).json({ error: 'Unauthorized: Invalid token' });
  }
};
