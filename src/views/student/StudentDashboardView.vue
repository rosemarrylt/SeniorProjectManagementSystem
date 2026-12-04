
<template>
  <div class="dashboard-wrapper">
    <!-- Animated Background -->
    <div class="bg-mesh">
      <div class="blob blob-1"></div>
      <div class="blob blob-2"></div>
      <div class="blob blob-3"></div>
      <div class="blob blob-4"></div>
    </div>

    <div class="dashboard-content">
      <!-- Welcome Section -->
      <div class="welcome-section" :class="{ visible: mounted }">
        <h1 class="welcome-title">
          {{ t('welcome') }}
          <span class="name-highlight">{{ studentName }}</span>!
        </h1>

        <p class="welcome-subtitle">
          {{ hasProject
            ? t('welcomeBackSubtitle')
            : t('welcomeNewStudentSubtitle')
          }}
        </p>
      </div>

      <!-- Cards -->
      <div class="cards-grid" :class="{ visible: mounted }">

        <!-- Card 1 -->
        <div
          class="project-card card-primary"
          @mouseenter="hoverCard1 = true"
          @mouseleave="hoverCard1 = false"
        >
          <div class="card-glow"></div>

          <div class="icon-wrap icon-primary">
            <img
              src="@/assets/Rocket.png"
              alt="Rocket"
              class="card-icon-img"
            />
          </div>

          <h2 class="card-title">
            {{ hasProject ? t('continueYourProject') : t('initializeProjectTeam') }}
          </h2>

          <p class="card-body">
            {{ hasProject
              ? t('projectReadyDescription')
              : t('initializeProjectDescription')
            }}
          </p>

          <button
            class="btn-primary"
            @click="handleProjectAction"
            :disabled="checkingProject"
          >
            <span class="btn-icon">+</span>
            {{ checkingProject
              ? t('checking')
              : hasProject
                ? t('viewMyProject')
                : t('createNewProject')
            }}
          </button>
        </div>

        <!-- Card 2 -->
        <div
          class="project-card card-secondary"
          @mouseenter="hoverCard2 = true"
          @mouseleave="hoverCard2 = false"
        >
          <div class="icon-wrap icon-secondary">
            <img
              src="@/assets/Light On.png"
              alt="Light On"
              class="card-icon-img"
            />
          </div>

          <h2 class="card-title">{{ t('needInspiration') }}</h2>

          <p class="card-body">
            {{ t('inspirationDescription') }}
          </p>

          <button
            class="btn-outline"
            @click="$router.push({ name: 'student-archive' })"
          >
            {{ t('browseProjectArchive') }}
          </button>
        </div>

      </div>

      <p v-if="projectError" class="project-error">
        {{ projectError }}
      </p>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { useRouter } from 'vue-router'

import { authService } from '@/services/authService'
import { projectAPI } from '@/services/api'
import { t } from '@/plugins/i18n'

const router = useRouter()

const mounted = ref(false)
const hoverCard1 = ref(false)
const hoverCard2 = ref(false)

const currentUser = ref({})
const myProject = ref(null)
const checkingProject = ref(true)
const projectError = ref('')

const studentName = computed(() => {
  const user = currentUser.value

  return (
    [user.firstName, user.lastName].filter(Boolean).join(' ') ||
    user.name ||
    user.studentId ||
    'Student'
  )
})

const hasProject = computed(() => Boolean(myProject.value?._id))

function unwrapUser(response) {
  let value = response

  // รองรับทั้งข้อมูลตรง ๆ และ response ที่ห่อด้วย data/user
  for (let i = 0; i < 4 && value && typeof value === 'object'; i++) {
    if (value._id || value.id || value.studentId) return value
    if (value.user) {
      value = value.user
      continue
    }
    if (value.data) {
      value = value.data
      continue
    }
    break
  }

  return value && typeof value === 'object' ? value : {}
}

function unwrapProjects(response) {
  let value = response

  // รองรับ Array, { data: [] }, { projects: [] },
  // และ { data: { success, data: [] } }
  for (let i = 0; i < 5; i++) {
    if (Array.isArray(value)) return value
    if (!value || typeof value !== 'object') return []

    if (Array.isArray(value.projects)) return value.projects
    if (Array.isArray(value.data)) return value.data

    if (value.projects && typeof value.projects === 'object') {
      value = value.projects
      continue
    }

    if (value.data && typeof value.data === 'object') {
      value = value.data
      continue
    }

    break
  }

  return []
}

function getId(value) {
  if (!value) return ''

  if (typeof value === 'string') return value

  return String(value._id || value.id || '')
}

async function loadDashboard() {
  checkingProject.value = true
  projectError.value = ''

  try {
    const userResponse = await authService.getMe()
    const user = unwrapUser(userResponse)

    if (!getId(user) && !user.studentId) {
      throw new Error('ไม่พบข้อมูลผู้ใช้จากระบบ กรุณาเข้าสู่ระบบใหม่')
    }

    currentUser.value = user

    const projectsResponse = await projectAPI.getAll()
    const projects = unwrapProjects(projectsResponse)

    const userId = getId(user)
    const studentId = user.studentId

    myProject.value = projects.find((project) => {
      const leaderId = getId(project.leader)

      const isLeader =
        leaderId === userId ||
        project.leader?.studentId === studentId

      const isAcceptedMember = (project.members || []).some((member) => {
        const memberUser = member.user

        const sameUser =
          getId(memberUser) === userId ||
          memberUser?.studentId === studentId

        return sameUser && member.invitationStatus === 'accepted'
      })

      return isLeader || isAcceptedMember
    }) || null

  } catch (error) {
    console.error('Dashboard loading error:', error)
    projectError.value = t('loadProjectError')
  } finally {
    checkingProject.value = false
  }
}

async function handleProjectAction() {
  if (checkingProject.value) return

  if (myProject.value?._id) {
    router.push({
      name: 'student-project',
      params: { id: myProject.value._id }
    })
  } else {
    router.push({ name: 'student-create' })
  }
}

onMounted(async () => {
  setTimeout(() => {
    mounted.value = true
  }, 100)

  await loadDashboard()
})
</script>

<style scoped>
@import url('https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700;800&display=swap');

.dashboard-wrapper {
  position: relative;
  min-height: 100vh;
  overflow: hidden;
  background: #f8f8ff;
  font-family: 'Plus Jakarta Sans', sans-serif;
}

/* Background */
.bg-mesh {
  position: absolute;
  inset: 0;
  z-index: 0;
  pointer-events: none;
}

.blob {
  position: absolute;
  border-radius: 50%;
  filter: blur(80px);
  opacity: 0.45;
  animation: blobFloat 12s ease-in-out infinite alternate;
}

.blob-1 {
  width: 520px;
  height: 520px;
  background: radial-gradient(circle, #c7d2fe, #a5b4fc);
  top: -120px;
  right: -80px;
}

.blob-2 {
  width: 400px;
  height: 400px;
  background: radial-gradient(circle, #fecdd3, #fda4af);
  bottom: -60px;
  left: -100px;
  animation-delay: 3s;
}

.blob-3 {
  width: 300px;
  height: 300px;
  background: radial-gradient(circle, #bbf7d0, #86efac);
  top: 30%;
  left: 20%;
  animation-delay: 6s;
}

.blob-4 {
  width: 350px;
  height: 350px;
  background: radial-gradient(circle, #e0e7ff, #c7d2fe);
  bottom: 10%;
  right: 15%;
  animation-delay: 2s;
}

@keyframes blobFloat {
  0% { transform: translate(0, 0) scale(1); }
  33% { transform: translate(20px, -25px) scale(1.04); }
  66% { transform: translate(-15px, 15px) scale(.97); }
  100% { transform: translate(10px, -10px) scale(1.02); }
}

/* Content */
.dashboard-content {
  position: relative;
  z-index: 1;
  max-width: 960px;
  margin: 0 auto;
  padding: 72px 32px 60px;
}

/* Welcome */
.welcome-section {
  margin-bottom: 52px;
  opacity: 0;
  transform: translateY(20px);
  transition: opacity .6s ease, transform .6s ease;
}

.welcome-section.visible {
  opacity: 1;
  transform: translateY(0);
}

.welcome-title {
  font-size: 2.1rem;
  font-weight: 800;
  color: #0f172a;
  letter-spacing: -.5px;
  margin-bottom: 10px;
}

.name-highlight {
  background: linear-gradient(135deg, #4f46e5, #818cf8);
  -webkit-background-clip: text;
  -webkit-text-fill-color: transparent;
  background-clip: text;
}

.welcome-subtitle {
  font-size: 1rem;
  color: #64748b;
  max-width: 480px;
  line-height: 1.6;
}

/* Cards */
.cards-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 24px;
  opacity: 0;
  transform: translateY(24px);
  transition: opacity .7s ease .2s, transform .7s ease .2s;
}

.cards-grid.visible {
  opacity: 1;
  transform: translateY(0);
}

.project-card {
  position: relative;
  background: rgba(255,255,255,.82);
  backdrop-filter: blur(18px);
  -webkit-backdrop-filter: blur(18px);
  border: 1px solid rgba(255,255,255,.9);
  border-radius: 20px;
  padding: 36px 32px;
  box-shadow: 0 4px 24px rgba(79,70,229,.07), 0 1px 4px rgba(0,0,0,.05);
  transition: transform .3s ease, box-shadow .3s ease;
  overflow: hidden;
}

.project-card:hover {
  transform: translateY(-6px);
  box-shadow: 0 16px 40px rgba(79,70,229,.14), 0 4px 12px rgba(0,0,0,.06);
}

.card-glow {
  position: absolute;
  top: -60px;
  left: -60px;
  width: 200px;
  height: 200px;
  background: radial-gradient(circle, rgba(99,102,241,.12), transparent 70%);
  pointer-events: none;
}

/* Icons */
.icon-wrap {
  width: 62px;
  height: 62px;
  border-radius: 16px;
  display: flex;
  align-items: center;
  justify-content: center;
  margin-bottom: 22px;
}

.icon-primary {
  background: linear-gradient(135deg, #eef2ff, #e0e7ff);
}

.icon-secondary {
  background: linear-gradient(135deg, #f1f5f9, #e2e8f0);
}

.card-icon-img {
  width: 32px;
  height: 32px;
  object-fit: contain;
}

/* Text */
.card-title {
  font-size: 1.2rem;
  font-weight: 800;
  color: #0f172a;
  margin-bottom: 10px;
  line-height: 1.35;
}

.card-body {
  font-size: .9rem;
  color: #64748b;
  line-height: 1.65;
  margin-bottom: 28px;
}

/* Buttons */
.btn-primary {
  width: 100%;
  padding: 14px 20px;
  background: linear-gradient(135deg, #4f46e5, #6366f1);
  color: #fff;
  border: none;
  border-radius: 12px;
  font-size: .95rem;
  font-weight: 700;
  font-family: 'Plus Jakarta Sans', sans-serif;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  letter-spacing: .2px;
  box-shadow: 0 4px 14px rgba(79,70,229,.35);
  transition: all .25s ease;
}

.btn-primary:hover:not(:disabled) {
  background: linear-gradient(135deg, #4338ca, #4f46e5);
  box-shadow: 0 6px 20px rgba(79,70,229,.45);
  transform: translateY(-1px);
}

.btn-primary:disabled {
  opacity: .6;
  cursor: wait;
}

.btn-icon {
  font-size: 1.2rem;
  line-height: 1;
}

.btn-outline {
  width: 100%;
  padding: 13px 20px;
  background: transparent;
  color: #4f46e5;
  border: 2px solid #c7d2fe;
  border-radius: 12px;
  font-size: .95rem;
  font-weight: 600;
  font-family: 'Plus Jakarta Sans', sans-serif;
  cursor: pointer;
  transition: all .25s ease;
}

.btn-outline:hover {
  background: #eef2ff;
  border-color: #a5b4fc;
  transform: translateY(-1px);
}

.project-error {
  margin-top: 20px;
  color: #dc2626;
  font-size: 13px;
}

@media (max-width: 680px) {
  .cards-grid {
    grid-template-columns: 1fr;
  }
}

@media (max-width: 480px) {
  .dashboard-content {
    width: 100%;
    padding: 35px 12px 38px;
  }

  .welcome-section {
    margin-bottom: 30px;
  }

  .welcome-title {
    font-size: clamp(23px, 6.5vw, 29px);
    line-height: 1.3;
    overflow-wrap: anywhere;
  }

  .welcome-subtitle {
    font-size: 12px;
    line-height: 1.65;
  }

  .cards-grid {
    grid-template-columns: minmax(0, 1fr);
    gap: 14px;
  }

  .project-card {
    padding: 23px 19px;
    border-radius: 17px;
  }

  .icon-wrap {
    width: 52px;
    height: 52px;
    margin-bottom: 16px;
  }

  .card-title {
    font-size: 17px;
  }

  .card-body {
    font-size: 12px;
    margin-bottom: 20px;
  }

  .btn-primary,
  .btn-outline {
    min-height: 46px;
    font-size: 13px;
  }

  .project-card:hover {
    transform: none;
  }
}
</style>
