import { AuthUser } from '../types';

const TOKEN_STORAGE_KEY = 'flashcard_auth_token';
const USER_STORAGE_KEY = 'flashcard_auth_user';

export function getStoredToken(): string | null {
  return localStorage.getItem(TOKEN_STORAGE_KEY);
}

export function getStoredUser(): AuthUser | null {
  const data = localStorage.getItem(USER_STORAGE_KEY);
  if (!data) return null;
  try {
    return JSON.parse(data);
  } catch {
    return null;
  }
}

export function saveAuthSession(token: string, user: AuthUser) {
  localStorage.setItem(TOKEN_STORAGE_KEY, token);
  localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(user));
}

export function clearAuthSession() {
  localStorage.removeItem(TOKEN_STORAGE_KEY);
  localStorage.removeItem(USER_STORAGE_KEY);
}

/**
 * Fetch current user from /api/auth/me
 */
export async function fetchCurrentUser(): Promise<AuthUser | null> {
  const token = getStoredToken();
  try {
    const res = await fetch('/api/auth/me', {
      headers: token ? { Authorization: `Bearer ${token}` } : {},
    });
    if (!res.ok) {
      clearAuthSession();
      return null;
    }
    const data = await res.json();
    if (data.user) {
      saveAuthSession(token || '', data.user);
      return data.user;
    }
    return null;
  } catch (err) {
    console.error('Failed to fetch current user:', err);
    return getStoredUser();
  }
}

/**
 * Check backend Google OAuth configuration status
 */
export async function fetchAuthConfig(): Promise<{
  googleConfigured: boolean;
  googleClientId: string | null;
  callbackUrl: string;
  appUrl: string;
}> {
  try {
    const res = await fetch('/api/auth/config');
    if (!res.ok) throw new Error('Failed to get auth config');
    return await res.json();
  } catch (err) {
    return {
      googleConfigured: false,
      googleClientId: null,
      callbackUrl: `${window.location.origin}/api/auth/google/callback`,
      appUrl: window.location.origin,
    };
  }
}

/**
 * Initiate Google OAuth sign in via Popup (Passport backend)
 */
export async function startGoogleSignIn(): Promise<{ authUrl: string; callbackUrl: string }> {
  const res = await fetch('/api/auth/google/url');
  if (!res.ok) {
    const data = await res.json().catch(() => ({}));
    throw new Error(data.error || 'Failed to initiate Google OAuth');
  }
  return await res.json();
}

/**
 * Sign out from Passport session
 */
export async function logoutUser(): Promise<void> {
  try {
    await fetch('/api/auth/logout', { method: 'POST' });
  } catch (err) {
    console.error('Logout error:', err);
  } finally {
    clearAuthSession();
  }
}
