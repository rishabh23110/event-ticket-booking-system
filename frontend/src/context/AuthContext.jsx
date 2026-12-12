import { createContext, useContext, useMemo, useState } from 'react';
import api from '../services/api';

const AuthContext = createContext(null);

function readSavedUser() {
  try {
    return JSON.parse(localStorage.getItem('gather_user'));
  } catch {
    return null;
  }
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(readSavedUser);

  function saveSession(session) {
    localStorage.setItem('gather_token', session.token);
    localStorage.setItem('gather_user', JSON.stringify(session.user));
    setUser(session.user);
  }

  async function login(credentials) {
    const { data } = await api.post('/auth/login', credentials);
    saveSession(data);
  }

  async function register(details) {
    const { data } = await api.post('/auth/register', details);
    saveSession(data);
  }

  async function logout() {
    try {
      if (localStorage.getItem('gather_token')) await api.post('/auth/logout');
    } finally {
      localStorage.removeItem('gather_token');
      localStorage.removeItem('gather_user');
      setUser(null);
    }
  }

  const value = useMemo(() => ({ user, login, register, logout }), [user]);
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  return useContext(AuthContext);
}
