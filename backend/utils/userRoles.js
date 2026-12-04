
const getUserRoles = (user) => {
  if (Array.isArray(user?.roles) && user.roles.length > 0) {
    return user.roles;
  }

  return user?.role ? [user.role] : [];
};

const hasRole = (user, requiredRole) => {
  return getUserRoles(user).includes(requiredRole);
};

const hasAnyRole = (user, requiredRoles = []) => {
  const roles = getUserRoles(user);
  return requiredRoles.some((role) => roles.includes(role));
};

module.exports = {
  getUserRoles,
  hasRole,
  hasAnyRole,
};
