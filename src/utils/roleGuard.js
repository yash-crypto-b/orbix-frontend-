const roleRank = {
  staff: 1,
  manager: 2,
  admin: 3,
  owner: 4,
};

export function hasRole(role, allowedRoles = []) {
  if (!allowedRoles.length) return true;
  const current = roleRank[String(role || '').toLowerCase()] || 0;
  return allowedRoles.some((allowed) => current >= (roleRank[String(allowed || '').toLowerCase()] || 0));
}
