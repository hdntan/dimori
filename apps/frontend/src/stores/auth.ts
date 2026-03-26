import { create } from 'zustand';

import type { User } from '@frontend/types/auth';

const AUTH_TOKEN_KEY = 'auth-token';

interface AuthStore {
  user: User | null;
  token: string | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  setAuth: (token: string, user: User) => void;
  setUser: (user: User) => void;
  setLoading: (loading: boolean) => void;
  logout: () => void;
  loadFromStorage: () => string | null;
}

export const useAuthStore = create<AuthStore>()((set) => ({
  user: null,
  token: null,
  isAuthenticated: false,
  isLoading: true,

  setAuth: (token, user) => {
    localStorage.setItem(AUTH_TOKEN_KEY, token);
    set({ token, user, isAuthenticated: true, isLoading: false });
  },

  setUser: (user) => {
    set({ user });
  },

  setLoading: (isLoading) => {
    set({ isLoading });
  },

  logout: () => {
    localStorage.removeItem(AUTH_TOKEN_KEY);
    set({ token: null, user: null, isAuthenticated: false, isLoading: false });
  },

  loadFromStorage: () => {
    const token = localStorage.getItem(AUTH_TOKEN_KEY);
    if (token) {
      set({ token, isLoading: true });
    } else {
      set({ isLoading: false });
    }
    return token;
  },
}));
