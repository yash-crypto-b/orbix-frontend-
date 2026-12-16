// Primary product roles: customer (assigned site) and contractor (manages
// projects). Customers rank below staff because operational actions that are
// staff-level stay gated; contractors rank above every legacy tier.
const roleRank = {
  customer: 0,
  staff: 1,
  manager: 2,
  admin: 3,
  owner: 4,
  contractor: 5,
};

export function hasRole(role, allowedRoles = []) {
  if (!allowedRoles.length) return true;
  const current = roleRank[String(role || '').toLowerCase()] || 0;
  return allowedRoles.some((allowed) => current >= (roleRank[String(allowed || '').toLowerCase()] || 0));
}
