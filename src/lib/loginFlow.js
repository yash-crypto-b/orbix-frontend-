import { projectApi } from '../api/projectApi';
import { useProjectStore } from '../store/projectStore';

// The server-issued session carries the selected Customer/Contractor mode.
// Contractors open the project workspace; customers open their assigned site.
const CONTRACTOR_ROLES = ['contractor', 'owner', 'admin'];

export const isContractorRole = (role) =>
  CONTRACTOR_ROLES.includes(String(role || '').trim().toLowerCase());

export async function resolvePostLoginDestination(authedUser) {
  const role = authedUser?.role;
  let projects = [];

  try {
    const payload = await projectApi.list();
    projects = Array.isArray(payload?.projects) ? payload.projects : [];
  } catch {
    // Listing can fail (DB hiccup / sync pending) — fall back to the
    // workspace so the user can pick manually instead of a blank screen.
  }

  const store = useProjectStore.getState();
  store.setProjects(projects);

  if (isContractorRole(role)) {
    return '/projects';
  }

  // Customer flow: zero or multiple assignments both need a picker;
  // exactly one opens the project dashboard directly.
  const openable = projects.filter((project) => project.status !== 'archived');
  if (openable.length === 1) {
    store.setActiveProject(openable[0]);
    return '/dashboard';
  }

  return '/projects';
}
