const { hasRole } = require("./userRoles");

const idOf = (value) => String(value?._id || value || "");

// Admin sees every project. Everyone else only sees projects they take part in:
// student (leader or listed member), advisor, co-advisor or committee member.
const projectAccessFilter = (user) => {
  if (hasRole(user, "admin")) return {};
  const id = user._id;
  return {
    $or: [
      { leader: id },
      { "members.user": id },
      { advisor: id },
      { coAdvisor: id },
      { committee: id },
    ],
  };
};

const canAccessProject = (user, project) => {
  if (!user || !project) return false;
  if (hasRole(user, "admin")) return true;
  const userId = idOf(user._id);
  return (
    idOf(project.leader) === userId ||
    idOf(project.advisor) === userId ||
    idOf(project.coAdvisor) === userId ||
    (project.members || []).some((member) => idOf(member.user) === userId) ||
    (project.committee || []).some((person) => idOf(person) === userId)
  );
};

module.exports = { projectAccessFilter, canAccessProject };
