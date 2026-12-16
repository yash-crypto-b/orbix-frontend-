import { create } from 'zustand';
import { persist } from 'zustand/middleware';

// Active project state (§42). The active project is persisted so a browser
// refresh inside /projects/:projectId/inventory keeps the exact same data
// scope (§43). The BACKEND still verifies access for every request — this
// store is only a UI convenience, never an authorization source.
export const useProjectStore = create(
  persist(
    (set) => ({
      hasHydrated: false,
      activeProject: null, // { id, name, projectCode, location }
      projects: [], // projects accessible to the signed-in account

      setHasHydrated: (hasHydrated) => set({ hasHydrated }),

      setActiveProject: (project) =>
        set({
          activeProject: project
            ? {
                id: project.id,
                name: project.name,
                projectCode: project.projectCode || '',
                location: project.location || '',
                status: project.status || 'active',
              }
            : null,
        }),

      setProjects: (projects) => set({ projects: Array.isArray(projects) ? projects : [] }),

      // Logout / project exit: collapse state immediately (§52).
      clearProjectState: () => set({ activeProject: null, projects: [] }),
    }),
    {
      name: 'orbix-project',
      partialize: (state) => ({
        activeProject: state.activeProject,
        projects: state.projects,
      }),
      onRehydrateStorage: () => (state) => state?.setHasHydrated(true),
    }
  )
);

export const getActiveProjectId = () =>
  useProjectStore.getState().activeProject?.id || null;
