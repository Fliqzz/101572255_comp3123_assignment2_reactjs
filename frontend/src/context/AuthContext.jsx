import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { setUnauthorizedHandler } from '../api/axiosClient';
import * as authApi from '../api/authApi';
import { clearSession, getStoredUser, getToken, isTokenExpired, saveSession } from '../utils/session';

const AuthContext = createContext(null);

// Read the saved session once at start-up; drop it if the token already expired.
function initialSession() {
  const token = getToken();
  if (!token || isTokenExpired(token)) {
    clearSession();
    return { token: null, user: null };
  }
  return { token, user: getStoredUser() };
}

export function AuthProvider({ children }) {
  const navigate = useNavigate();
  const [session, setSession] = useState(initialSession);

  const login = useCallback(async (credentials) => {
    const data = await authApi.login(credentials);
    saveSession(data.token, data.data.user);
    setSession({ token: data.token, user: data.data.user });
    return data.data.user;
  }, []);

  const logout = useCallback(
    (message) => {
      clearSession();
      setSession({ token: null, user: null });
      // replace: the protected page is swapped out of history, so Back cannot return to it.
      navigate('/login', { replace: true, state: message ? { message } : undefined });
    },
    [navigate]
  );

  // Any 401 from a protected API call ends the session and sends the user to /login.
  useEffect(() => {
    setUnauthorizedHandler((serverMessage) => {
      logout(serverMessage || 'Your session has ended. Please log in again.');
    });
    return () => setUnauthorizedHandler(null);
  }, [logout]);

  // Keep several open tabs in sync: logging out in one tab logs out the others.
  useEffect(() => {
    const onStorage = (e) => {
      if (e.key === 'token' && !e.newValue) setSession({ token: null, user: null });
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, []);

  const value = useMemo(
    () => ({ user: session.user, isAuthenticated: Boolean(session.token), login, logout }),
    [session, login, logout]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside <AuthProvider>');
  return ctx;
};
