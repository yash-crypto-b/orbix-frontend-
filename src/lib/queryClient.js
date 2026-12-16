import { QueryClient } from '@tanstack/react-query';

const MAX_CACHE = 500;

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      refetchOnWindowFocus: false,
      refetchOnReconnect: false,
      retry: 1,
      staleTime: 5 * 60 * 1000,
      gcTime: 30 * 60 * 1000,
    },
  },
});

// All data is fetched under project-scoped keys (:projectId:...). Clearing
// them on project switch / logout guarantees no stale cross-project data.
export const clearProjectCache = () => {
  const removed = [];
  queryClient
    .getQueryCache()
    .getAll()
    .forEach((query) => {
      const key = Array.isArray(query.queryKey) ? query.queryKey : [query.queryKey];
      if (key.includes('projects')) removed.push(query.queryKey);
    });
  removed.forEach((key) => queryClient.removeQueries({ queryKey: key }));
};

export const createProjectQueryKey = (...parts) => ['projects', ...parts];

window.__orbixCacheMax = MAX_CACHE;
