// context/AuthContext.jsx
import { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { clearCurrentUser, initializeData } from '../utils/storage';
import {
  getAuthToken,
  setAuthToken,
  clearAuthToken,
  loginRequest,
  registerRequest,
  getMeRequest,
} from '../utils/api';

const AuthContext = createContext(null);

export function normalizeRole(role) {
  if (typeof role !== 'string') return '';
  return role.trim().toUpperCase();
}

function normalizeUser(user) {
  if (!user) return null;
  const role = normalizeRole(user.role) || 'RELAWAN';
  const rawSkills = user.keahlian ?? user.skills;
  const keahlian = Array.isArray(rawSkills)
    ? rawSkills
    : typeof rawSkills === 'string' && rawSkills.trim()
      ? rawSkills.split(',').map((s) => s.trim()).filter(Boolean)
      : [];

  return {
    ...user,
    nama: user.nama || user.name || '',
    name: user.name || user.nama || '',
    noHp: user.noHp || user.phone || '',
    phone: user.phone || user.noHp || '',
    keahlian,
    role,
  };
}

export function AuthProvider({ children }) {
  const [currentUser, setCurrentUserState] = useState(null);
  const [loading, setLoading] = useState(true);

  const loadSession = useCallback(async () => {
    initializeData();
    const token = getAuthToken();

    if (!token) {
      setCurrentUserState(null);
      setLoading(false);
      return;
    }

    const res = await getMeRequest();
    if (res.ok && res.data) {
      setCurrentUserState(normalizeUser(res.data));
    } else if (res.status === 401 || res.status === 403 || res.status === 404) {
      clearAuthToken();
      clearCurrentUser();
      setCurrentUserState(null);
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    loadSession();
  }, [loadSession]);

  async function login(email, password) {
    const res = await loginRequest(email, password);

    if (!res.ok || !res.data?.token || !res.data?.user) {
      return {
        success: false,
        message: res.message || 'Email atau password salah.',
      };
    }

    setAuthToken(res.data.token);
    const normalized = normalizeUser(res.data.user);
    setCurrentUserState(normalized);

    return { success: true, user: normalized };
  }

  function logout() {
    clearAuthToken();
    clearCurrentUser();
    setCurrentUserState(null);
  }

  async function register(formData) {
    const payload = {
      name: formData.nama,
      email: formData.email,
      phone: formData.noHp,
      password: formData.password,
      skills: Array.isArray(formData.keahlian)
        ? formData.keahlian.join(', ')
        : formData.keahlian || '',
    };

    const res = await registerRequest(payload);
    if (!res.ok) {
      return {
        success: false,
        message: res.message || 'Registrasi gagal diproses.',
      };
    }

    // Setelah registrasi berhasil, login otomatis menggunakan kredensial yang baru dibuat (role RELAWAN)
    return login(formData.email, formData.password);
  }

  async function refreshUser() {
    const token = getAuthToken();
    if (!token) {
      setCurrentUserState(null);
      return;
    }
    const res = await getMeRequest();
    if (res.ok && res.data) {
      setCurrentUserState(normalizeUser(res.data));
    }
  }

  return (
    <AuthContext.Provider value={{ currentUser, loading, login, logout, register, refreshUser }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth harus digunakan di dalam AuthProvider');
  return ctx;
}
