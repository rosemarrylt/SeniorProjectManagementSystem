import { createRouter, createWebHistory } from 'vue-router'

import Welcome from '@/views/WelcomeView.vue'

// PUBLIC GUIDELINES
import GuidelinesView from '@/views/GuidelinesView.vue'

// ADMIN
import AdminDashboard from '@/views/admin/DashboardView.vue'
import UserManagementView from '@/components/admin/UserManagementView.vue'
import SystemSettingsView from '@/components/admin/SystemSettingsView.vue'
import ProjectScoreView from '@/views/admin/ProjectScoreView.vue'
import GuidelinesManagementView from '@/views/admin/GuidelinesManagementView.vue'
import ArchiveManagementView from '@/views/admin/ArchiveManagementView.vue'
import AcademicProgramManagementView from '@/views/admin/AcademicProgramManagementView.vue'

// STUDENT
import StudentDashboard from '@/views/student/StudentDashboardView.vue'
import StudentProjectView from '@/views/student/StudentProjectView.vue'
import CreateProjectView from '@/views/student/CreateProjectView.vue'
import SubmissionView from '@/views/student/SubmissionView.vue'
import ProjectArchiveView from '@/views/student/ProjectArchiveView.vue'
import InviteeDashboardView from '@/views/student/InviteeDashboardView.vue'

// INSTRUCTOR
import InstructorDashboard from '@/views/Instructor/InstructorDashboard.vue'
import InvitationView from '@/views/Instructor/InvitationView.vue'
import EvaluationView from '@/views/Instructor/EvaluationView.vue'
import MyProjectsView from '@/views/Instructor/MyProjectsView.vue'
import EvaluationListView from '@/views/Instructor/EvaluationListView.vue'

// INVITATION RESPONSE
import InvitationResponseView from '@/views/InvitationResponseView.vue'
import { authService } from '@/services/authService'

const routes = [
  // WELCOME
  {
    path: '/',
    name: 'welcome',
    component: Welcome
  },

  // PUBLIC GUIDELINES
  {
    path: '/guidelines',
    name: 'public-guidelines',
    component: GuidelinesView
  },

  // PUBLIC ARCHIVE
  {
    path: '/archive',
    name: 'public-archive',
    component: ProjectArchiveView
  },

  // STUDENT
  {
    path: '/student/dashboard',
    name: 'dashboard',
    component: StudentDashboard
  },
  {
    path: '/student/project/:id',
    name: 'student-project',
    component: StudentProjectView,
    props: true
  },
  {
    path: '/student/create',
    name: 'student-create',
    component: CreateProjectView
  },
  {
    path: '/student/submissions',
    name: 'student-submissions',
    component: SubmissionView
  },
  {
    path: '/student/archive',
    name: 'student-archive',
    component: ProjectArchiveView
  },

  // INVITATION RESPONSE
  {
    path: '/invitation/:token',
    name: 'invitation-response',
    component: InvitationResponseView,
    props: true
  },

  // INVITEE DASHBOARD
  {
    path: '/student/invited-dashboard',
    name: 'invitee-dashboard',
    component: InviteeDashboardView
  },

  // ADMIN
  {
    path: '/admin/dashboard',
    name: 'admin-dashboard',
    component: AdminDashboard,
    meta: { requiresAuth: true, roles: ['admin'] }
  },
  {
    path: '/admin/user-management',
    name: 'user-management',
    component: UserManagementView,
    meta: { requiresAuth: true, roles: ['admin'] }
  },
  {
    path: '/admin/system-settings',
    name: 'system-settings',
    component: SystemSettingsView,
    meta: { requiresAuth: true, roles: ['admin'] }
  },
  {
    path: '/admin/department-management',
    name: 'department-management',
    redirect: { name: 'system-settings' }
  },
  {
    path: '/admin/academic-programs',
    name: 'academic-programs',
    component: AcademicProgramManagementView,
    meta: { requiresAuth: true, roles: ['admin'] }
  },
  {
    path: '/admin/project-score/:projectId',
    name: 'project-score',
    component: ProjectScoreView,
    props: true,
    meta: { requiresAuth: true, roles: ['admin'] }
  },
  {
    path: '/admin/archive',
    name: 'admin-archive',
    component: ArchiveManagementView,
    meta: { requiresAuth: true, roles: ['admin'] }
  },
  {
    path: '/admin/guidelines',
    name: 'admin-guidelines',
    component: GuidelinesManagementView,
    meta: { requiresAuth: true, roles: ['admin'] }
  },

  // INSTRUCTOR DASHBOARD
  {
    path: '/instructor/dashboard',
    name: 'instructor-dashboard',
    component: InstructorDashboard
  },
  {
    path: '/instructor/invitations',
    name: 'instructor-invitations',
    component: InvitationView
  },
  {
    path: '/instructor/projects',
    name: 'instructor-projects',
    component: MyProjectsView
  },
  {
    path: '/instructor/evaluations',
    name: 'instructor-evaluations',
    component: EvaluationListView
  },
  {
    path: '/instructor/evaluations/:projectId',
    name: 'instructor-evaluation-detail',
    component: EvaluationView,
    props: true
  },

  // LEGACY ROUTES
  {
    path: '/instructor/evaluate',
    name: 'instructor-evaluate',
    redirect: { name: 'instructor-evaluations' }
  },
  {
    path: '/instructor/evaluate/:projectId',
    name: 'instructor-evaluate-detail',
    redirect: to => ({
      name: 'instructor-evaluation-detail',
      params: { projectId: to.params.projectId }
    })
  },

  // NOT FOUND
  {
    path: '/:pathMatch(.*)*',
    name: 'not-found',
    redirect: '/'
  }
]

const router = createRouter({
  history: createWebHistory(),
  routes,

  scrollBehavior() {
    return { top: 0 }
  }
})

router.beforeEach(async (to) => {
  if (!to.matched.some(record => record.meta.requiresAuth)) return true

  if (!authService.isLoggedIn()) {
    return { name: 'welcome', query: { redirect: to.fullPath } }
  }

  try {
    const user = await authService.getMe()

    const roles = Array.isArray(user?.roles) && user.roles.length
      ? user.roles
      : [user?.role].filter(Boolean)

    const allowedRoles = to.matched.flatMap(
      record => record.meta.roles || []
    )

    if (
      allowedRoles.length &&
      !allowedRoles.some(role => roles.includes(role))
    ) {
      return { name: 'welcome' }
    }

    return true
  } catch {
    authService.logout()
    return { name: 'welcome', query: { redirect: to.fullPath } }
  }
})

export default router