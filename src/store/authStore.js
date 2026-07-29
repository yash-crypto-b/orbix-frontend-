import { create } from 'zustand';
import { persist } from 'zustand/middleware';

export const useAuthStore = create(
  persist(
    (set, get) => ({
      accessToken: null,
      refreshToken: null,
      role: 'manager',
      user: null,
      setTokens: ({ accessToken, refreshToken, user } = {}) =>
        set((state) => {
          const nextUser = user ?? state.user;
          return {
            accessToken: accessToken ?? state.accessToken,
            refreshToken: refreshToken ?? state.refreshToken,
            user: user ?? state.user,
            role: nextUser?.role ?? state.role,
          };
        }),
      setUser: (user) => set({ user }),
      setRole: (role) => set({ role }),
      logout: () => set({ accessToken: null, refreshToken: null, user: null, role: 'manager' }),
    }),
    {
      name: 'orbix-auth',
      partialize: (state) => ({
        accessToken: state.accessToken,
        refreshToken: state.refreshToken,
        role: state.role,
        user: state.user,
      }),
    }
  )
);
