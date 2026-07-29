const roleRank = {
  staff: 1,
  manager: 2,
  admin: 3,
};

export function hasRole(role, allowedRoles = []) {
  if (!allowedRoles.length) return true;
  return allowedRoles.some((allowed) => roleRank[role] >= roleRank[allowed]);
}
