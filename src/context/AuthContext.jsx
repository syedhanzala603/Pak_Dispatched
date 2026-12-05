import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { onAuthStateChanged, signInWithPopup, signOut } from 'firebase/auth';
import { apiFetch, setSessionToken } from '../lib/api.ts';
import { auth, googleAuthProvider } from '../lib/firebase.ts';

const AuthContext = createContext(null);

export function isInAppMobileBrowser() {
  if (typeof navigator === 'undefined') return false;
  const ua = navigator.userAgent || '';
  return /FBAN|FBAV|Instagram|WhatsApp|Line\/|MicroMessenger|Snapchat|;\s*wv\)/i.test(ua);
}

export function canAccessPath(accountType, pathname) {
  if (!accountType || !pathname) return false;
  if (pathname.startsWith('/dashboard/shipper')) {
    return accountType === 'shipper';
  }
  if (pathname.startsWith('/dashboard/carrier')) {
    return accountType === 'carrier';
  }
  return true;
}

export function getDashboardPathForRole(accountType) {
  return accountType === 'carrier' ? '/dashboard/carrier' : '/dashboard/shipper';
}

export function getPostLoginPath(user) {
  if (!user) return '/sign-in';
  if (user.isAdmin && !user.onboarded) return '/admin';
  if (!user.onboarded) return '/sign-up';
  if (!user.isAdmin && user.verificationStatus !== 'Verified') {
    return '/verification-status';
  }
  if (user.isAdmin) return '/admin';
  return getDashboardPathForRole(user.accountType);
}

export function AuthProvider({ children }) {
  const [firebaseUser, setFirebaseUser] = useState(null);
  const [localAuthenticated, setLocalAuthenticated] = useState(false);
  const localAuthRef = useRef(false);
  const syncRunIdRef = useRef(0);
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [authError, setAuthError] = useState('');

  useEffect(() => {
    let active = true;
    const unsubscribe = onAuthStateChanged(auth, async (fbUser) => {
      const runId = ++syncRunIdRef.current;
      if (!active) return;

      setFirebaseUser(fbUser);
      if (!fbUser) {
        if (localAuthRef.current) {
          setLoading(false);
          return;
        }
        setLoading(true);
        try {
          const data = await apiFetch('/api/auth/me');
          if (!active || syncRunIdRef.current !== runId) return;
          if (data?.user) {
            localAuthRef.current = true;
            setLocalAuthenticated(true);
            setUser(data.user);
            setAuthError('');
          } else {
            setLocalAuthenticated(false);
            setUser(null);
          }
        } catch {
          if (!active || syncRunIdRef.current !== runId) return;
          localAuthRef.current = false;
          setLocalAuthenticated(false);
          setUser(null);
        } finally {
          if (active && syncRunIdRef.current === runId) {
            setLoading(false);
          }
        }
        return;
      }

      setSessionToken(null);
      localAuthRef.current = false;
      setLocalAuthenticated(false);
      setLoading(true);
      try {
        const data = await apiFetch('/api/auth/me');
        if (!active || syncRunIdRef.current !== runId) return;
        setUser(data.user);
        setAuthError('');
      } catch (error) {
        if (!active || syncRunIdRef.current !== runId) return;
        console.error('Failed to sync authenticated user:', error);
        setUser(null);
        setAuthError(error instanceof Error ? error.message : 'Unable to verify session.');
      } finally {
        if (active && syncRunIdRef.current === runId) {
          setLoading(false);
        }
      }
    });

    return () => {
      active = false;
      unsubscribe();
    };
  }, []);

  async function signInWithGoogle() {
    setAuthError('');
    setSessionToken(null);
    localAuthRef.current = false;
    setLocalAuthenticated(false);
    try {
      await signInWithPopup(auth, googleAuthProvider);
      const data = await apiFetch('/api/auth/me');
      syncRunIdRef.current += 1;
      setUser(data.user);
      setLoading(false);
      return { ok: true, user: data.user };
    } catch (error) {
      const code = error && typeof error === 'object' ? error.code : '';
      const host = typeof window !== 'undefined' ? window.location.hostname : '';
      const inApp = isInAppMobileBrowser();
      let message = 'Google sign-in could not be completed. Please try again.';
      if (code === 'auth/unauthorized-domain') {
        message = `Google Sign-In is not authorized for domain "${host}". Please open the official Pak Dispatched App URL, or sign in with Email & Password.`;
      } else if (code === 'auth/operation-not-supported-in-this-environment' || inApp) {
        message =
          'Google Sign-In is blocked inside mobile in-app browsers (like WhatsApp or Facebook). Please open this link in Chrome or Safari, or sign in with Email & Password.';
      } else if (code === 'auth/popup-blocked') {
        message =
          'Popups were blocked by your mobile browser. Allow popups in browser settings and retry, or use Email & Password.';
      } else if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
        message =
          'Google sign-in popup was closed before finishing. On mobile, make sure you are using Chrome or Safari (not an in-app browser).';
      } else if (code === 'auth/network-request-failed') {
        message = 'Network error while connecting to Google Sign-In. Check your internet connection and retry.';
      } else if (code === 'auth/internal-error') {
        message =
          'Google Sign-In could not complete on this browser. Try opening in Chrome or Safari, or use Email & Password.';
      } else if (error instanceof Error && error.message) {
        message = error.message;
      }
      setAuthError(message);
      return { ok: false, error: message, code };
    }
  }

  async function registerWithEmail({ email, password, fullName = '' }) {
    setAuthError('');
    try {
      if (auth.currentUser) {
        await signOut(auth).catch(() => {});
      }
      setSessionToken(null);
      const data = await apiFetch('/api/auth/register', {
        method: 'POST',
        body: JSON.stringify({ email, password, fullName }),
      });
      setSessionToken(data.token);
      syncRunIdRef.current += 1;
      localAuthRef.current = true;
      setLocalAuthenticated(true);
      setFirebaseUser(null);
      setUser(data.user);
      setLoading(false);
      return { ok: true, user: data.user };
    } catch (error) {
      const message =
        error instanceof Error && error.message
          ? error.message
          : 'Unable to register with email and password.';
      setAuthError(message);
      return { ok: false, error: message };
    }
  }

  async function signInWithEmail({ email, password }) {
    setAuthError('');
    try {
      if (auth.currentUser) {
        await signOut(auth).catch(() => {});
      }
      setSessionToken(null);
      const data = await apiFetch('/api/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email, password }),
      });
      setSessionToken(data.token);
      syncRunIdRef.current += 1;
      localAuthRef.current = true;
      setLocalAuthenticated(true);
      setFirebaseUser(null);
      setUser(data.user);
      setLoading(false);
      return { ok: true, user: data.user };
    } catch (error) {
      const message =
        error instanceof Error && error.message
          ? error.message
          : 'Invalid email or password.';
      const code = error && typeof error === 'object' ? error.code : undefined;
      setAuthError(message);
      return { ok: false, error: message, code };
    }
  }

  const completeOnboarding = useCallback(async (payload) => {
    const data = await apiFetch('/api/auth/onboarding', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    setUser(data.user);
    return { ok: true, user: data.user, notification: data.notification };
  }, []);

  const updateSessionProfile = useCallback(async (updatedFields) => {
    const data = await apiFetch('/api/profile', {
      method: 'PATCH',
      body: JSON.stringify(updatedFields),
    });
    setUser(data.user);
    return data.user;
  }, []);

  const refreshSession = useCallback(async () => {
    const data = await apiFetch('/api/auth/me');
    setUser(data.user);
    return data.user;
  }, []);

  const syncUser = useCallback((nextUser) => {
    if (nextUser) {
      setUser((prev) => {
        if (
          prev &&
          prev.id === nextUser.id &&
          prev.verificationStatus === nextUser.verificationStatus &&
          prev.verificationNotes === nextUser.verificationNotes &&
          prev.verificationReviewedAt === nextUser.verificationReviewedAt &&
          prev.verificationSubmittedAt === nextUser.verificationSubmittedAt &&
          prev.ntnNumber === nextUser.ntnNumber &&
          prev.registrationNumber === nextUser.registrationNumber &&
          prev.onboarded === nextUser.onboarded &&
          prev.hasPassword === nextUser.hasPassword
        ) {
          return prev;
        }
        return nextUser;
      });
    }
  }, []);

  const submitCompanyVerification = useCallback(async (payload) => {
    const data = await apiFetch('/api/profile/verification', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    setUser(data.user);
    return data.user;
  }, []);

  const setAccountPassword = useCallback(async ({ currentPassword, newPassword }) => {
    const data = await apiFetch('/api/auth/password', {
      method: 'POST',
      body: JSON.stringify({ currentPassword, newPassword }),
    });
    if (data?.user) {
      setUser(data.user);
    }
    return data.user;
  }, []);

  const logout = useCallback(async () => {
    syncRunIdRef.current += 1;
    try {
      setSessionToken(null);
      localAuthRef.current = false;
      setLocalAuthenticated(false);
      await Promise.allSettled([
        apiFetch('/api/auth/logout', { method: 'POST' }),
        signOut(auth),
      ]);
    } finally {
      setFirebaseUser(null);
      setUser(null);
      setAuthError('');
    }
  }, []);

  const hasSession = Boolean((firebaseUser || localAuthenticated) && user);
  const isAuthenticated = Boolean(hasSession && user.onboarded);
  const needsOnboarding = Boolean(hasSession && !user.onboarded);
  const isVerified = Boolean(
    isAuthenticated && (user.isAdmin || user.verificationStatus === 'Verified')
  );
  const needsVerification = Boolean(
    isAuthenticated && !user.isAdmin && user.verificationStatus !== 'Verified'
  );

  return (
    <AuthContext.Provider
      value={{
        firebaseUser,
        hasSession,
        user,
        loading,
        authError,
        isAuthenticated,
        needsOnboarding,
        isVerified,
        needsVerification,
        signInWithGoogle,
        registerWithEmail,
        signInWithEmail,
        completeOnboarding,
        updateSessionProfile,
        refreshSession,
        syncUser,
        submitCompanyVerification,
        setAccountPassword,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside AuthProvider');
  }
  return ctx;
}
