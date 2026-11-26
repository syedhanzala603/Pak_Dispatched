import {createContext, useContext, useState} from 'react';

const USERS_STORAGE_KEY = 'pak_dispatched_users';
const SESSION_STORAGE_KEY = 'pak_dispatched_session';

const AuthContext = createContext(null);

function safeReadJson(key, fallback) {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw);
  } catch {
    return fallback;
  }
}

function safeWriteJson(key, value) {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage quota errors in restricted sandboxes
  }
}

function normalizePhone(value) {
  const digits = String(value || '').replace(/[\s\-+()]/g, '');
  if (digits.startsWith('92') && digits.length >= 12) {
    return `0${digits.slice(2)}`;
  }
  if (digits.startsWith('3') && digits.length === 10) {
    return `0${digits}`;
  }
  return digits;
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

export function AuthProvider({children}) {
  const [user, setUser] = useState(() => {
    const savedSession = safeReadJson(SESSION_STORAGE_KEY, null);
    if (
      savedSession &&
      (savedSession.accountType === 'shipper' || savedSession.accountType === 'carrier')
    ) {
      return savedSession;
    }
    return null;
  });

  function getSavedUsers() {
    const list = safeReadJson(USERS_STORAGE_KEY, []);
    return Array.isArray(list) ? list : [];
  }

  function register(userPayload) {
    const users = getSavedUsers();
    const normalizedEmail = userPayload.email.trim().toLowerCase();
    const normalizedPhone = normalizePhone(userPayload.phone);

    const duplicate = users.find(
      (u) =>
        u.email.toLowerCase() === normalizedEmail ||
        normalizePhone(u.phone) === normalizedPhone
    );

    if (duplicate) {
      return {
        ok: false,
        error:
          'An account with this email or phone number already exists. Please sign in instead.',
      };
    }

    const newUser = {
      id: `USR-${Date.now()}`,
      accountType: userPayload.accountType === 'carrier' ? 'carrier' : 'shipper',
      name: userPayload.contactPerson.trim(),
      contactPerson: userPayload.contactPerson.trim(),
      companyName: userPayload.companyName.trim(),
      email: normalizedEmail,
      phone: userPayload.phone.trim(),
      city: userPayload.city,
      businessAddress: userPayload.businessAddress.trim(),
      transportType: userPayload.transportType || '',
      vehicleCount: userPayload.vehicleCount || '',
      password: userPayload.password,
    };

    const nextUsers = [...users, newUser];
    safeWriteJson(USERS_STORAGE_KEY, nextUsers);

    const sessionUser = {...newUser};
    delete sessionUser.password;
    safeWriteJson(SESSION_STORAGE_KEY, sessionUser);
    setUser(sessionUser);

    return {ok: true, user: sessionUser};
  }

  function login(identifier, password) {
    const users = getSavedUsers();
    const trimmedId = String(identifier || '').trim().toLowerCase();
    const normalizedInputPhone = normalizePhone(identifier);

    const matchedUser = users.find((u) => {
      const emailMatch = u.email.toLowerCase() === trimmedId;
      const phoneMatch =
        normalizedInputPhone.length >= 10 &&
        normalizePhone(u.phone) === normalizedInputPhone;
      return emailMatch || phoneMatch;
    });

    if (!matchedUser || matchedUser.password !== password) {
      return {
        ok: false,
        error:
          'Invalid email/phone or password. Please check your saved demo credentials or create an account.',
      };
    }

    const sessionUser = {...matchedUser};
    delete sessionUser.password;
    safeWriteJson(SESSION_STORAGE_KEY, sessionUser);
    setUser(sessionUser);

    return {ok: true, user: sessionUser};
  }

  function updateSessionProfile(updatedFields) {
    if (!user) return;
    const normalizedEmail = updatedFields.email
      ? String(updatedFields.email).trim().toLowerCase()
      : user.email;
    const nextSession = {
      ...user,
      ...updatedFields,
      email: normalizedEmail,
      name: updatedFields.contactPerson || user.name,
      companyName:
        updatedFields.businessName ||
        updatedFields.companyName ||
        user.companyName,
    };

    safeWriteJson(SESSION_STORAGE_KEY, nextSession);
    setUser(nextSession);

    const users = getSavedUsers();
    const updatedUsers = users.map((u) =>
      u.id === user.id ? {...u, ...nextSession, password: u.password} : u
    );
    safeWriteJson(USERS_STORAGE_KEY, updatedUsers);
  }

  function logout() {
    try {
      window.localStorage.removeItem(SESSION_STORAGE_KEY);
    } catch {
      // Ignore storage errors
    }
    setUser(null);
  }

  return (
    <AuthContext.Provider
      value={{
        user,
        isAuthenticated: Boolean(user),
        hasRegisteredAccounts: getSavedUsers().length > 0,
        register,
        login,
        logout,
        updateSessionProfile,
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
