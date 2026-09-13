import { create } from 'zustand';
import { persist } from 'zustand/middleware';

export const useAuthStore = create(
  persist(
    (set) => ({
      hasHydrated: false,
      accessToken: null,
      refreshToken: null,
      role: 'owner',
      user: null,
      setHasHydrated: (hasHydrated) => set({ hasHydrated }),
      setTokens: ({ accessToken, refreshToken, user } = {}) =>
        set((state) => {
          const nextUser = user ?? state.user;
          return {
            accessToken: accessToken ?? state.accessToken,
            refreshToken: refreshToken ?? state.refreshToken,
            user: user ?? state.user,
            role: 'owner',
          };
        }),
      setUser: (user) => set({ user }),
      setRole: (role) =>
        set((state) => {
          const nextRole = String(role || '').trim().toLowerCase() || 'staff';
          return {
            role: nextRole,
            user: state.user ? { ...state.user, role: nextRole } : state.user,
          };
        }),
      logout: () => set({ accessToken: null, refreshToken: null, user: null, role: 'owner' }),
    }),
    {
      name: 'orbix-auth',
      partialize: (state) => ({
        accessToken: state.accessToken,
        refreshToken: state.refreshToken,
        role: state.role,
        user: state.user,
      }),
      onRehydrateStorage: () => (state) => {
        state?.setRole('owner');
        state?.setHasHydrated(true);
      },
    }
  )
);
