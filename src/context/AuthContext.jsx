import { createContext, useContext, useEffect, useRef, useState } from 'react';
import { onAuthStateChanged, signInWithPopup, signOut } from 'firebase/auth';
import { apiFetch, setSessionToken } from '../lib/api.ts';
import { auth, googleAuthProvider } from '../lib/firebase.ts';

const AuthContext = createContext(null);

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
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [authError, setAuthError] = useState('');

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (fbUser) => {
      setFirebaseUser(fbUser);
      if (!fbUser) {
        if (!localAuthRef.current) {
          setUser(null);
        }
        setLoading(false);
        return;
      }

      setSessionToken(null);
      localAuthRef.current = false;
      setLocalAuthenticated(false);
      setLoading(true);
      try {
        const data = await apiFetch('/api/auth/me');
        setUser(data.user);
        setAuthError('');
      } catch (error) {
        console.error('Failed to sync authenticated user:', error);
        setUser(null);
        setAuthError(error instanceof Error ? error.message : 'Unable to verify session.');
      } finally {
        setLoading(false);
      }
    });

    return () => unsubscribe();
  }, []);

  async function signInWithGoogle() {
    setAuthError('');
    setSessionToken(null);
    localAuthRef.current = false;
    setLocalAuthenticated(false);
    try {
      await signInWithPopup(auth, googleAuthProvider);
      const data = await apiFetch('/api/auth/me');
      setUser(data.user);
      return { ok: true, user: data.user };
    } catch (error) {
      const code = error && typeof error === 'object' ? error.code : '';
      let message = 'Google sign-in could not be completed. Please try again.';
      if (code === 'auth/popup-closed-by-user') {
        message = 'Google sign-in popup was closed before finishing.';
      } else if (code === 'auth/popup-blocked') {
        message = 'Popups were blocked by your browser. Please allow popups and try again.';
      } else if (error instanceof Error && error.message) {
        message = error.message;
      }
      setAuthError(message);
      return { ok: false, error: message };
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
      localAuthRef.current = true;
      setLocalAuthenticated(true);
      setFirebaseUser(null);
      setUser(data.user);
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
      localAuthRef.current = true;
      setLocalAuthenticated(true);
      setFirebaseUser(null);
      setUser(data.user);
      return { ok: true, user: data.user };
    } catch (error) {
      const message =
        error instanceof Error && error.message
          ? error.message
          : 'Invalid email or password.';
      setAuthError(message);
      return { ok: false, error: message };
    }
  }

  async function completeOnboarding(payload) {
    const data = await apiFetch('/api/auth/onboarding', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    setUser(data.user);
    return { ok: true, user: data.user, notification: data.notification };
  }

  async function updateSessionProfile(updatedFields) {
    const data = await apiFetch('/api/profile', {
      method: 'PATCH',
      body: JSON.stringify(updatedFields),
    });
    setUser(data.user);
    return data.user;
  }

  async function refreshSession() {
    const data = await apiFetch('/api/auth/me');
    setUser(data.user);
    return data.user;
  }

  function syncUser(nextUser) {
    if (nextUser) {
      setUser(nextUser);
    }
  }

  async function submitCompanyVerification(payload) {
    const data = await apiFetch('/api/profile/verification', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    setUser(data.user);
    return data.user;
  }

  async function logout() {
    try {
      setSessionToken(null);
      localAuthRef.current = false;
      setLocalAuthenticated(false);
      await signOut(auth);
    } finally {
      setFirebaseUser(null);
      setUser(null);
      setAuthError('');
    }
  }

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
