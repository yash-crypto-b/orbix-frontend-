import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { useProjectStore } from './projectStore';
import { clearProjectCache } from '../lib/queryClient';

// role mirrors the server-issued session role selected at login. The backend
// verifies credentials before issuing it and checks project membership for
// every project-scoped request.
export const useAuthStore = create(
  persist(
    (set) => ({
      hasHydrated: false,
      accessToken: null,
      refreshToken: null,
      role: null,
      user: null,
      setHasHydrated: (hasHydrated) => set({ hasHydrated }),
      setTokens: ({ accessToken, refreshToken, user } = {}) =>
        set((state) => {
          const nextUser = user ?? state.user;
          const nextRole = String(nextUser?.role || '').trim().toLowerCase() || state.role || 'staff';
          return {
            accessToken: accessToken ?? state.accessToken,
            refreshToken: refreshToken ?? state.refreshToken,
            user: nextUser,
            role: nextRole,
          };
        }),
      setUser: (user) => set((state) => ({
        user,
        role: String(user?.role || '').trim().toLowerCase() || state.role,
      })),
      setRole: (role) =>
        set((state) => {
          const nextRole = String(role || '').trim().toLowerCase() || 'staff';
          return {
            role: nextRole,
            user: state.user ? { ...state.user, role: nextRole } : state.user,
          };
        }),
      logout: () => {
        // Purge authentication, active project and all cached project data.
        useProjectStore.getState().clearProjectState();
        clearProjectCache();
        set({ accessToken: null, refreshToken: null, user: null, role: null });
      },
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
        state?.setHasHydrated(true);
      },
    }
  )
);
