<template>
  <div class="my-projects-page">
    <InstructorAppBar />

    <!-- Same animated background as Instructor Dashboard -->
    <div class="bg-mesh" aria-hidden="true">
      <div class="blob blob-1"></div>
      <div class="blob blob-2"></div>
      <div class="blob blob-3"></div>
      <div class="blob blob-4"></div>
    </div>

    <main class="page-container">
      <header class="page-header">
        <div>
          <div class="breadcrumb">
            <span>{{ tr('instructor') }}</span>
            <v-icon size="14">mdi-chevron-right</v-icon>
            <strong>{{ tr('myProjects') }}</strong>
          </div>

          <div class="eyebrow">
            <span class="eyebrow-line"></span>
            {{ tr('projectManagement') }}
          </div>

          <h1>{{ tr('myProjects') }}</h1>
          <p class="page-subtitle">
            {{ tr('pageSubtitle') }}
          </p>
        </div>

        <button class="refresh-button" @click="loadProjects" :disabled="loading">
          <v-icon size="18">mdi-refresh</v-icon>
          {{ loading ? tr('loading') : tr('refresh') }}
        </button>
      </header>

      <!-- SUMMARY -->
      <section class="summary-grid">
        <article class="summary-card">
          <div class="summary-icon blue">
            <v-icon>mdi-folder-multiple-outline</v-icon>
          </div>
          <div>
            <span>{{ tr('allProjects') }}</span>
            <strong>{{ assignedProjects.length }}</strong>
            <small>{{ tr('assignedProjects') }}</small>
          </div>
        </article>

        <article class="summary-card">
          <div class="summary-icon sky">
            <v-icon>mdi-account-star-outline</v-icon>
          </div>
          <div>
            <span>{{ tr('advisor') }}</span>
            <strong>{{ advisorCount }}</strong>
            <small>{{ tr('advisorProjects') }}</small>
          </div>
        </article>

        <article class="summary-card">
          <div class="summary-icon green">
            <v-icon>mdi-account-group-outline</v-icon>
          </div>
          <div>
            <span>{{ tr('committee') }}</span>
            <strong>{{ committeeCount }}</strong>
            <small>{{ tr('committeeProjects') }}</small>
          </div>
        </article>
      </section>

      <!-- PROJECT LIST -->
      <section class="projects-panel">
        <div class="panel-heading">
          <div class="heading-left">
            <div class="heading-icon">
              <v-icon>mdi-folder-open-outline</v-icon>
            </div>
            <div>
              <h2>{{ tr('projectList') }}</h2>
              <p>{{ tr('projectListSubtitle') }}</p>
            </div>
          </div>
          <span class="project-count">{{ filteredProjects.length }} {{ tr("projectList") }}</span>
        </div>

        <div class="filters">
          <label class="search-box">
            <v-icon color="#91A0B8">mdi-magnify</v-icon>
            <input v-model="search" type="search" :placeholder="tr('searchPlaceholder')" />
            <button v-if="search" class="clear-btn" @click="search = ''" aria-label="ล้างคำค้น">
              <v-icon size="16">mdi-close</v-icon>
            </button>
          </label>

          <select v-model="roleFilter" class="filter-select" aria-label="กรองบทบาท">
            <option value="all">{{ tr("allRoles") }}</option>
            <option value="advisor">{{ tr("searchRoleAdvisor") }}</option>
            <option value="committee">{{ tr("searchRoleCommittee") }}</option>
          </select>
        </div>

        <div v-if="errorMessage" class="error-state">
          <v-icon color="#C74444">mdi-alert-circle-outline</v-icon>
          <span>{{ errorMessage }}</span>
          <button @click="loadProjects">{{ tr('tryAgain') }}</button>
        </div>

        <div v-else-if="loading" class="loading-state">
          <v-progress-circular indeterminate color="#4F7FE8" size="38" />
          <p>{{ tr('loadingProjects') }}</p>
        </div>

        <div v-else-if="filteredProjects.length === 0" class="empty-state">
          <div class="empty-icon">
            <v-icon size="42">mdi-folder-search-outline</v-icon>
          </div>
          <h3>{{ assignedProjects.length ? tr('noSearchResults') : tr('noAssignedProjects') }}</h3>
          <p>
            {{ assignedProjects.length
              ? tr('changeSearch')
              : tr('noAssignedHint') }}
          </p>
          <button v-if="search || roleFilter !== 'all'" class="reset-btn" @click="resetFilters">
            {{ tr('clearFilters') }}
          </button>
        </div>

        <div v-else class="project-grid">
          <article v-for="(project, index) in filteredProjects" :key="project._id" class="project-card">
            <div class="card-top">
              <div class="project-avatar">
                <v-icon size="24">mdi-file-document-outline</v-icon>
              </div>
              <span class="project-code">PROJECT {{ String(index + 1).padStart(2, '0') }}</span>
              <span class="year-chip">AY {{ project.academicYear || '-' }}</span>
            </div>

            <h3 class="project-name">
              {{ project.projectNameEN || project.projectNameTH || tr('untitled') }}
            </h3>
            <p class="project-thai-name">
              {{ project.projectNameTH || tr('noThaiName') }}
            </p>
            <p class="project-description">
              {{ project.description || tr('noDescription') }}
            </p>

            <div class="project-facts">
              <div class="fact">
                <v-icon size="17">mdi-account-outline</v-icon>
                <span>{{ displayPerson(project.leader) }}</span>
              </div>
              <div class="fact">
                <v-icon size="17">mdi-account-group-outline</v-icon>
                <span>{{ memberCount(project) }} {{ tr('members') }}</span>
              </div>
            </div>

            <div class="role-row">
              <span class="field-label">{{ tr('yourRole') }}</span>
              <div class="role-tags">
                <span v-for="role in myRoles(project)" :key="role" class="role-tag" :class="role">
                  <v-icon size="13">{{ role === 'advisor' ? 'mdi-account-star-outline' : 'mdi-account-group-outline' }}</v-icon>
                  {{ role === 'advisor' ? tr('advisor') : tr('committee') }}
                </span>
              </div>
            </div>

            <div class="phase-block">
              <div class="phase-heading">
                <span class="field-label">{{ tr('currentPhase') }}</span>
                <strong>{{ phaseLabel(project.currentPhase) }}</strong>
              </div>
              <div class="phase-track">
                <span
                  v-for="step in 5"
                  :key="step"
                  class="phase-dot"
                  :class="{ completed: step <= phaseNumber(project.currentPhase) }"
                ></span>
              </div>
              <div class="phase-caption">
                <span>{{ phaseNumber(project.currentPhase) ? `${phaseNumber(project.currentPhase)} / 5 ${tr('phases')}` : tr('noProgress') }}</span>
                <span>{{ tr('projectProgress') }}</span>
              </div>
            </div>

            <button class="view-button" @click="openDetails(project)">
              <span>{{ tr('viewProject') }}</span>
              <v-icon size="17">mdi-arrow-top-right</v-icon>
            </button>
          </article>
        </div>

        <div v-if="filteredProjects.length" class="panel-footer">
          <span>{{ tr('showing') }} {{ filteredProjects.length }} {{ tr('of') }} {{ assignedProjects.length }} {{ tr('assigned') }}</span>
          <button @click="loadProjects" :disabled="loading">
            <v-icon size="16">mdi-refresh</v-icon>
            {{ tr('refreshList') }}
          </button>
        </div>
      </section>

      <footer class="page-footer">
        <span>Senior Project Management System</span>
        <span>{{ tr('workspace') }}</span>
      </footer>
    </main>

    <!-- PROJECT DETAILS DIALOG -->
    <v-dialog v-model="detailsOpen" max-width="760" scrollable>
      <v-card v-if="selectedProject" rounded="xl" class="details-dialog">
        <div class="dialog-header">
          <div>
            <span class="dialog-eyebrow">{{ tr('projectDetails') }}</span>
            <h2>{{ selectedProject.projectNameEN || selectedProject.projectNameTH || tr('untitled') }}</h2>
            <p>{{ selectedProject.projectNameTH || tr('noThaiTitle') }}</p>
          </div>
          <v-btn icon="mdi-close" variant="text" @click="detailsOpen = false" aria-label="ปิด" />
        </div>

        <v-card-text class="dialog-content">
          <div class="detail-section">
            <h3><v-icon color="#4F7FE8">mdi-information-outline</v-icon> {{ tr('projectOverview') }}</h3>
            <p>{{ selectedProject.description || tr('noDescription') }}</p>
            <div class="overview-grid">
              <div><span>{{ tr('academicYear') }}</span><strong>{{ selectedProject.academicYear || '-' }}</strong></div>
              <div><span>{{ tr('currentPhase') }}</span><strong>{{ phaseLabel(selectedProject.currentPhase) }}</strong></div>
              <div><span>{{ tr('yourRoleLabel') }}</span><strong>{{ myRoles(selectedProject).map(role => role === 'advisor' ? tr('advisor') : tr('committee')).join(', ') }}</strong></div>
              <div><span>{{ tr('projectStatus') }}</span><strong>{{ selectedProject.status || tr('notSpecified') }}</strong></div>
            </div>
          </div>

          <div class="detail-section">
            <h3><v-icon color="#4F7FE8">mdi-account-group-outline</v-icon> {{ tr('projectMembers') }}</h3>
            <div v-if="projectPeople(selectedProject).length" class="people-list">
              <div v-for="(person, i) in projectPeople(selectedProject)" :key="person.key || i" class="person-row">
                <v-avatar color="#EDF3FF" size="36">
                  <v-icon color="#4F7FE8" size="19">mdi-account</v-icon>
                </v-avatar>
                <div class="person-info">
                  <strong>{{ person.name }}</strong>
                  <span>{{ person.detail }}</span>
                </div>
                <span class="person-role">{{ person.role }}</span>
              </div>
            </div>
            <p v-else class="muted-text">{{ tr('noMembers') }}</p>
          </div>

          <div class="detail-section">
            <h3><v-icon color="#4F7FE8">mdi-timeline-clock-outline</v-icon> {{ tr('projectPhases') }}</h3>
            <div class="phase-list">
              <div v-for="(phase, i) in phases" :key="phase.key" class="phase-row">
                <span class="phase-index" :class="{ done: phaseNumber(selectedProject.currentPhase) > i }">
                  {{ i + 1 }}
                </span>
                <span>{{ phase.label }}</span>
                <v-spacer />
                <v-icon v-if="phaseNumber(selectedProject.currentPhase) > i" color="#159B75" size="18">mdi-check-circle</v-icon>
                <span v-else-if="phaseNumber(selectedProject.currentPhase) === i + 1" class="current-label">{{ tr("current") }}</span>
                <span v-else class="upcoming-label">{{ tr("upcoming") }}</span>
              </div>
            </div>
          </div>
        </v-card-text>

        <v-card-actions class="dialog-actions">
          <v-btn variant="outlined" color="#71809A" @click="detailsOpen = false">{{ tr('close') }}</v-btn>
          <v-btn color="#253B6E" @click="goToEvaluations(selectedProject)">
            {{ tr('goEvaluations') }}
            <v-icon end>mdi-arrow-right</v-icon>
          </v-btn>
        </v-card-actions>
      </v-card>
    </v-dialog>
  </div>
</template>

<script setup>
import { computed, inject, onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import InstructorAppBar from '@/components/appbar/InstructorAppBar.vue'

const router = useRouter()
const languageState = inject('languageState', { locale: localStorage.getItem('app_language') === 'th' ? 'th' : 'en' })
const words = {
  th: {
    instructor:'อาจารย์ผู้สอน', myProjects:'โครงการของฉัน', projectManagement:'การจัดการโครงการ',
    pageSubtitle:'โครงการที่คุณได้รับมอบหมายและตอบรับแล้ว', loading:'กำลังโหลด...', refresh:'รีเฟรชข้อมูล',
    allProjects:'โครงการทั้งหมด', assignedProjects:'โครงการที่ได้รับมอบหมาย', advisor:'อาจารย์ที่ปรึกษา',
    advisorProjects:'โครงการในฐานะอาจารย์ที่ปรึกษา', committee:'กรรมการ', committeeProjects:'โครงการในฐานะกรรมการ',
    projectList:'รายการโครงการ', projectListSubtitle:'ติดตามข้อมูลและความคืบหน้าของแต่ละโครงการ',
    searchPlaceholder:'ค้นหาชื่อโครงการ...', allRoles:'ทุกบทบาท', searchRoleAdvisor:'อาจารย์ที่ปรึกษา',
    searchRoleCommittee:'กรรมการ', tryAgain:'ลองอีกครั้ง', loadingProjects:'กำลังโหลดโครงการ...',
    noSearchResults:'ไม่พบโครงการที่ค้นหา', noAssignedProjects:'ยังไม่มีโครงการที่ได้รับมอบหมาย',
    changeSearch:'ลองเปลี่ยนคำค้นหาหรือตัวกรองบทบาท', noAssignedHint:'โครงการจะแสดงที่นี่หลังจากคุณตอบรับคำเชิญและได้รับมอบหมายเรียบร้อยแล้ว',
    clearFilters:'ล้างตัวกรอง', untitled:'ไม่มีชื่อโครงการ', noThaiName:'ไม่มีชื่อโครงการภาษาไทย',
    noDescription:'ไม่มีรายละเอียดโครงการ', notAssigned:'ยังไม่ได้กำหนด', members:'สมาชิก',
    yourRole:'บทบาทของคุณ', currentPhase:'ระยะปัจจุบัน', phases:'ขั้นตอน', noProgress:'ยังไม่ระบุความคืบหน้า',
    projectProgress:'ความคืบหน้าโครงการ', viewProject:'ดูโครงการ', showing:'กำลังแสดง', of:'จาก',
    assigned:'โครงการที่ได้รับมอบหมาย', refreshList:'รีเฟรชรายการ', workspace:'พื้นที่ทำงานอาจารย์',
    projectDetails:'รายละเอียดโครงการ', projectOverview:'ภาพรวมโครงการ', noThaiTitle:'ไม่มีชื่อภาษาไทย',
    academicYear:'ปีการศึกษา', yourRoleLabel:'บทบาทของคุณ', projectStatus:'สถานะโครงการ',
    notSpecified:'ไม่ระบุ', projectMembers:'สมาชิกโครงการ', noMembers:'ไม่มีข้อมูลสมาชิก',
    projectPhases:'ขั้นตอนโครงการ', current:'ปัจจุบัน', upcoming:'ถัดไป', close:'ปิด',
    goEvaluations:'ไปยังหน้าประเมิน', leader:'หัวหน้าทีม', member:'สมาชิก',
    unknownMember:'ไม่ทราบชื่อสมาชิก', unknown:'ไม่ทราบข้อมูล',
    phaseProposal:'ข้อเสนอโครงการ', phaseProgress1:'ความก้าวหน้าครั้งที่ 1',
    phaseProgress2:'ความก้าวหน้าครั้งที่ 2', phaseFinalPresentation:'นำเสนอผลงานรอบสุดท้าย',
    phaseFinalDocumentation:'เอกสารฉบับสมบูรณ์',
    loadTokenError:'ไม่พบ Token กรุณาเข้าสู่ระบบใหม่',
    readTokenError:'ไม่สามารถอ่านรหัสผู้ใช้จาก Token ได้', loadError:'ไม่สามารถโหลดโครงการได้'
  },
  en: {
    instructor:'Instructor', myProjects:'My Projects', projectManagement:'PROJECT MANAGEMENT',
    pageSubtitle:'Projects assigned to you and accepted.', loading:'Loading...', refresh:'Refresh Data',
    allProjects:'All Projects', assignedProjects:'Assigned projects', advisor:'Advisor',
    advisorProjects:'Projects as Advisor', committee:'Committee', committeeProjects:'Projects as Committee',
    projectList:'Project List', projectListSubtitle:'Track information and progress for each project.',
    searchPlaceholder:'Search project name...', allRoles:'All Roles', searchRoleAdvisor:'Advisor',
    searchRoleCommittee:'Committee', tryAgain:'Try Again', loadingProjects:'Loading projects...',
    noSearchResults:'No matching projects found', noAssignedProjects:'No assigned projects yet',
    changeSearch:'Try changing your search or role filter.',
    noAssignedHint:'Projects will appear here after you accept an invitation and are assigned.',
    clearFilters:'Clear Filters', untitled:'Untitled Project', noThaiName:'No Thai project name',
    noDescription:'No project description available.', notAssigned:'Not assigned', members:'Members',
    yourRole:'YOUR ROLE', currentPhase:'CURRENT PHASE', phases:'Phases',
    noProgress:'Progress not specified', projectProgress:'Project Progress', viewProject:'View Project',
    showing:'Showing', of:'of', assigned:'assigned projects', refreshList:'Refresh List',
    workspace:'Instructor Workspace', projectDetails:'Project Details', projectOverview:'Project Overview',
    noThaiTitle:'No Thai title', academicYear:'Academic Year', yourRoleLabel:'Your Role',
    projectStatus:'Project Status', notSpecified:'Not specified', projectMembers:'Project Members',
    noMembers:'No member information available.', projectPhases:'Project Phases', current:'Current',
    upcoming:'Upcoming', close:'Close', goEvaluations:'Go to Evaluations', leader:'Leader',
    member:'Member', unknownMember:'Unknown member', unknown:'Unknown',
    phaseProposal:'Proposal', phaseProgress1:'Progress 1', phaseProgress2:'Progress 2',
    phaseFinalPresentation:'Final Presentation', phaseFinalDocumentation:'Final Documentation',
    loadTokenError:'Authentication token not found. Please sign in again.',
    readTokenError:'Unable to read user ID from the authentication token.',
    loadError:'Unable to load projects.'
  }
}
const locale = computed(() => languageState?.locale === 'th' ? 'th' : 'en')
function tr(key) { return words[locale.value]?.[key] ?? words.en[key] ?? key }
const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000/api').replace(/\/$/, '')

const projects = ref([])
const currentUserId = ref('')
const loading = ref(false)
const errorMessage = ref('')
const search = ref('')
const roleFilter = ref('all')
const detailsOpen = ref(false)
const selectedProject = ref(null)

const phases = [
  { key: 'proposal', get label() { return tr('phaseProposal') } },
  { key: 'progress1', get label() { return tr('phaseProgress1') } },
  { key: 'progress2', get label() { return tr('phaseProgress2') } },
  { key: 'finalPresentation', get label() { return tr('phaseFinalPresentation') } },
  { key: 'finalDocumentation', get label() { return tr('phaseFinalDocumentation') } }
]

function getCurrentUserIdFromToken() {
  const token = localStorage.getItem('auth_token')
  if (!token) return ''

  try {
    const payload = token.split('.')[1]
    const normalized = payload.replace(/-/g, '+').replace(/_/g, '/')
    const decoded = JSON.parse(decodeURIComponent(
      atob(normalized).split('').map(char =>
        '%' + char.charCodeAt(0).toString(16).padStart(2, '0')
      ).join('')
    ))
    return String(decoded.userId || decoded.id || decoded._id || '')
  } catch (error) {
    console.error('Cannot read user ID from token:', error)
    return ''
  }
}

function idOf(value) {
  if (!value) return ''
  return String(typeof value === 'object' ? value._id || value.id || '' : value)
}

function personName(person) {
  if (!person) return ''
  if (typeof person === 'string') return person
  const name = `${person.firstName || ''} ${person.lastName || ''}`.trim()
  return name || person.email || person.studentId || tr('unknown')
}

function displayPerson(person) {
  return personName(person) || tr('notAssigned')
}

function myRoles(project) {
  const id = currentUserId.value
  if (!id) return []

  const roles = []
  if ([project.advisor, project.coAdvisor].some(person => idOf(person) === id)) {
    roles.push('advisor')
  }
  if (Array.isArray(project.committee) && project.committee.some(person => idOf(person) === id)) {
    roles.push('committee')
  }
  return roles
}

const assignedProjects = computed(() =>
  projects.value.filter(project => myRoles(project).length > 0)
)

const filteredProjects = computed(() => {
  const keyword = search.value.trim().toLowerCase()

  return assignedProjects.value.filter(project => {
    const name = `${project.projectNameEN || ''} ${project.projectNameTH || ''}`.toLowerCase()
    const matchesSearch = !keyword || name.includes(keyword)
    const roles = myRoles(project)
    const matchesRole = roleFilter.value === 'all' || roles.includes(roleFilter.value)
    return matchesSearch && matchesRole
  })
})

const advisorCount = computed(() =>
  assignedProjects.value.filter(project => myRoles(project).includes('advisor')).length
)

const committeeCount = computed(() =>
  assignedProjects.value.filter(project => myRoles(project).includes('committee')).length
)

function memberCount(project) {
  return Array.isArray(project.members) ? project.members.length : 0
}

function phaseNumber(value) {
  const index = phases.findIndex(phase => phase.key === value)
  return index === -1 ? 0 : index + 1
}

function phaseLabel(value) {
  return phases.find(phase => phase.key === value)?.label || value || 'Not started'
}

function displayMember(member) {
  const user = member?.user || member
  return {
    key: idOf(user),
    name: personName(user) || tr('unknownMember'),
    detail: user?.studentId || user?.email || '',
    role: member?.role || (member?.isLeader ? tr('leader') : tr('member'))
  }
}

function projectPeople(project) {
  const people = []

  if (project.leader) {
    people.push({
      key: `leader-${idOf(project.leader)}`,
      name: personName(project.leader),
      detail: project.leader.studentId || project.leader.email || '',
      role: 'Project Leader'
    })
  }

  if (Array.isArray(project.members)) {
    project.members.forEach(member => {
      people.push(displayMember(member))
    })
  }

  if (project.advisor) {
    people.push({
      key: `advisor-${idOf(project.advisor)}`,
      name: personName(project.advisor),
      detail: project.advisor.email || '',
      role: 'Advisor'
    })
  }

  if (project.coAdvisor) {
    people.push({
      key: `coadvisor-${idOf(project.coAdvisor)}`,
      name: personName(project.coAdvisor),
      detail: project.coAdvisor.email || '',
      role: 'Co-Advisor'
    })
  }

  if (Array.isArray(project.committee)) {
    project.committee.forEach((person, index) => {
      people.push({
        key: `committee-${idOf(person) || index}`,
        name: personName(person),
        detail: person?.email || '',
        role: 'Committee'
      })
    })
  }

  return people
}

function openDetails(project) {
  selectedProject.value = project
  detailsOpen.value = true
}

function goToEvaluations(project) {
  detailsOpen.value = false
  router.push({
    name: 'instructor-evaluation-detail',
    params: { projectId: project._id }
  })
}

function resetFilters() {
  search.value = ''
  roleFilter.value = 'all'
}

async function loadProjects() {
  loading.value = true
  errorMessage.value = ''

  try {
    const token = localStorage.getItem('auth_token')
    if (!token) throw new Error(tr('loadTokenError'))

    currentUserId.value = getCurrentUserIdFromToken()
    if (!currentUserId.value) {
      throw new Error(tr('readTokenError'))
    }

    const response = await fetch(`${API_BASE_URL}/projects`, {
      headers: { Authorization: `Bearer ${token}` }
    })

    const result = await response.json().catch(() => ({}))
    if (!response.ok) {
      throw new Error(result.message || `โหลดโครงการไม่สำเร็จ (${response.status})`)
    }

    const data = result.data || result.projects || []
    projects.value = Array.isArray(data) ? data : []
  } catch (error) {
    console.error('Load instructor projects error:', error)
    errorMessage.value = error.message || tr('loadError')
  } finally {
    loading.value = false
  }
}

onMounted(loadProjects)
</script>

<style scoped>
* { box-sizing: border-box; }

.my-projects-page {
  position: relative;
  isolation: isolate;
  min-height: 100vh;
  overflow: hidden;
  background: #f8f8ff;
  color: #17233d;
  font-family: "Plus Jakarta Sans", Inter, "Segoe UI", sans-serif;
}

.page-container {
  width: min(1440px, 100%);
  margin: 0 auto;
  padding: 36px 42px 28px;
}

.page-header {
  display: flex;
  justify-content: space-between;
  align-items: flex-end;
  gap: 20px;
  margin-bottom: 28px;
}

.breadcrumb {
  display: flex;
  align-items: center;
  gap: 7px;
  margin-bottom: 20px;
  color: #9aa7bb;
  font-size: 12px;
}
.breadcrumb strong { color: #4f7fe8; }

.eyebrow {
  display: flex;
  align-items: center;
  gap: 9px;
  margin-bottom: 8px;
  color: #4f7fe8;
  font-size: 11px;
  font-weight: 800;
  letter-spacing: 1.5px;
}
.eyebrow-line {
  width: 23px;
  height: 2px;
  border-radius: 3px;
  background: #4f7fe8;
}

.page-header h1 {
  margin: 0;
  color: #253b6e;
  font-size: clamp(28px, 3vw, 38px);
  font-weight: 800;
  letter-spacing: -1px;
}
.page-subtitle {
  margin: 9px 0 0;
  color: #8997af;
  font-size: 14px;
}

.refresh-button {
  display: flex;
  align-items: center;
  gap: 9px;
  padding: 12px 18px;
  border: 0;
  border-radius: 10px;
  background: #253b6e;
  color: white;
  font-size: 13px;
  font-weight: 700;
  cursor: pointer;
}
.refresh-button:disabled { opacity: .6; cursor: wait; }

.summary-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 17px;
  margin-bottom: 25px;
}
.summary-card {
  display: flex;
  align-items: center;
  gap: 15px;
  min-height: 112px;
  padding: 20px;
  border: 1px solid #e5ebf5;
  border-radius: 15px;
  background: white;
  box-shadow: 0 6px 20px rgba(37, 59, 110, .035);
}
.summary-icon {
  display: grid;
  width: 49px;
  height: 49px;
  flex: 0 0 49px;
  place-items: center;
  border-radius: 13px;
}
.summary-icon.blue { color: #3976e8; background: #edf3ff; }
.summary-icon.sky { color: #2494d2; background: #eaf7ff; }
.summary-icon.green { color: #169b75; background: #e9f8f2; }
.summary-card span, .summary-card small { display: block; }
.summary-card span { color: #8492a9; font-size: 11px; font-weight: 700; }
.summary-card strong { display: block; margin: 2px 0; color: #253b6e; font-size: 27px; line-height: 1.2; }
.summary-card small { color: #a2adbd; font-size: 10px; }

.projects-panel {
  padding: 26px;
  border: 1px solid #e3eaf5;
  border-radius: 18px;
  background: white;
  box-shadow: 0 8px 28px rgba(37, 59, 110, .04);
}
.panel-heading, .heading-left {
  display: flex;
  align-items: center;
}
.panel-heading { justify-content: space-between; gap: 14px; margin-bottom: 22px; }
.heading-left { gap: 12px; }
.heading-icon {
  display: grid;
  width: 44px;
  height: 44px;
  place-items: center;
  border-radius: 12px;
  color: #3976e8;
  background: #edf3ff;
}
.heading-left h2 { margin: 0; color: #253b6e; font-size: 19px; font-weight: 800; }
.heading-left p { margin: 4px 0 0; color: #97a4b8; font-size: 12px; }
.project-count {
  padding: 8px 13px;
  border-radius: 30px;
  color: #4774ce;
  background: #edf3ff;
  font-size: 11px;
  font-weight: 800;
  white-space: nowrap;
}

.filters { display: flex; gap: 11px; margin-bottom: 22px; }
.search-box {
  display: flex;
  align-items: center;
  gap: 9px;
  width: min(430px, 100%);
  min-height: 43px;
  padding: 0 12px;
  border: 1px solid #dfe7f3;
  border-radius: 9px;
}
.search-box:focus-within { border-color: #6b94ed; box-shadow: 0 0 0 3px rgba(79,127,232,.08); }
.search-box input { width: 100%; border: 0; outline: 0; color: #253b6e; font: inherit; font-size: 12px; }
.search-box input::placeholder { color: #a2adbd; }
.clear-btn { display: grid; width: 25px; height: 25px; place-items: center; border: 0; border-radius: 50%; color: #8291a9; background: #f0f3f8; cursor: pointer; }
.filter-select { min-width: 150px; padding: 0 12px; border: 1px solid #dfe7f3; border-radius: 9px; outline: 0; color: #586b89; background: white; font: inherit; font-size: 12px; }

.project-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 17px; }
.project-card {
  min-width: 0;
  padding: 20px;
  border: 1px solid #e5ebf5;
  border-radius: 14px;
  background: white;
  transition: .2s ease;
}
.project-card:hover { border-color: #bfd0f2; box-shadow: 0 8px 22px rgba(37,59,110,.07); transform: translateY(-2px); }
.card-top { display: flex; align-items: center; gap: 10px; margin-bottom: 17px; }
.project-avatar { display: grid; width: 42px; height: 42px; place-items: center; border-radius: 12px; color: #3976e8; background: #edf3ff; }
.project-code { color: #a1aec1; font-size: 9px; font-weight: 800; letter-spacing: 1px; }
.year-chip { margin-left: auto; padding: 6px 9px; border-radius: 20px; color: #5476bd; background: #f0f4fc; font-size: 9px; font-weight: 800; }
.project-name { margin: 0; color: #253b6e; font-size: 16px; font-weight: 800; overflow-wrap: anywhere; }
.project-thai-name { margin: 5px 0 8px; color: #7787a0; font-size: 12px; }
.project-description { display: -webkit-box; min-height: 34px; margin: 0; overflow: hidden; color: #9aa6b9; font-size: 11px; line-height: 1.6; -webkit-box-orient: vertical; -webkit-line-clamp: 2; }
.project-facts { display: flex; flex-wrap: wrap; gap: 14px; margin-top: 16px; }
.fact { display: flex; align-items: center; gap: 6px; color: #7889a4; font-size: 10px; }
.role-row { margin-top: 17px; }
.field-label { display: block; margin-bottom: 7px; color: #a1aec0; font-size: 9px; font-weight: 800; letter-spacing: .9px; }
.role-tags { display: flex; flex-wrap: wrap; gap: 6px; }
.role-tag { display: inline-flex; align-items: center; gap: 5px; padding: 6px 10px; border-radius: 25px; font-size: 10px; font-weight: 800; }
.role-tag.advisor { color: #356bc5; background: #edf3ff; }
.role-tag.committee { color: #168765; background: #eaf8f2; }
.phase-block { margin-top: 17px; padding: 13px; border-radius: 10px; background: #f7f9fd; }
.phase-heading { display: flex; align-items: center; justify-content: space-between; gap: 8px; }
.phase-heading .field-label { margin: 0; }
.phase-heading strong { color: #526784; font-size: 11px; }
.phase-track { display: flex; gap: 5px; margin-top: 12px; }
.phase-dot { height: 5px; flex: 1; border-radius: 5px; background: #e1e7f0; }
.phase-dot.completed { background: #4f7fe8; }
.phase-caption { display: flex; justify-content: space-between; margin-top: 7px; color: #9aa7ba; font-size: 9px; }
.view-button {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 9px;
  width: 100%;
  min-height: 41px;
  margin-top: 17px;
  border: 0;
  border-radius: 9px;
  color: white;
  background: #253b6e;
  font-size: 11px;
  font-weight: 800;
  cursor: pointer;
  transition: .2s;
}
.view-button:hover { background: #4269b5; }

.loading-state, .empty-state { display: flex; align-items: center; justify-content: center; flex-direction: column; min-height: 260px; text-align: center; }
.loading-state p { margin-top: 12px; color: #8493aa; font-size: 12px; }
.empty-icon { display: grid; width: 72px; height: 72px; margin-bottom: 15px; place-items: center; border-radius: 20px; color: #7195dc; background: #edf3ff; }
.empty-state h3 { margin: 0; color: #253b6e; font-size: 16px; }
.empty-state p { max-width: 420px; margin: 8px 0 0; color: #98a5b8; font-size: 11px; line-height: 1.7; }
.reset-btn { margin-top: 15px; padding: 8px 13px; border: 1px solid #dce6f5; border-radius: 8px; color: #4774ce; background: white; font-size: 11px; cursor: pointer; }
.error-state { display: flex; align-items: center; gap: 10px; padding: 13px; border-radius: 10px; color: #b43f3f; background: #fff1f1; font-size: 12px; }
.error-state button { margin-left: auto; border: 0; color: #b43f3f; background: transparent; font-weight: 800; cursor: pointer; }
.panel-footer { display: flex; justify-content: space-between; align-items: center; gap: 10px; margin-top: 21px; padding-top: 16px; border-top: 1px solid #edf1f7; color: #9aa7ba; font-size: 10px; }
.panel-footer button { display: flex; align-items: center; gap: 6px; border: 0; color: #5476bd; background: transparent; font-size: 10px; font-weight: 700; cursor: pointer; }
.page-footer { display: flex; justify-content: space-between; gap: 12px; padding: 20px 3px 0; color: #a4afc0; font-size: 10px; }

/* DETAILS DIALOG */
.details-dialog { overflow: hidden; }
.dialog-header { display: flex; justify-content: space-between; align-items: flex-start; gap: 15px; padding: 24px 25px 18px; border-bottom: 1px solid #edf1f7; }
.dialog-eyebrow { color: #4f7fe8; font-size: 9px; font-weight: 800; letter-spacing: 1.3px; }
.dialog-header h2 { margin: 7px 0 4px; color: #253b6e; font-size: 20px; overflow-wrap: anywhere; }
.dialog-header p { margin: 0; color: #8795ab; font-size: 12px; }
.dialog-content { padding: 20px 25px !important; }
.detail-section + .detail-section { margin-top: 23px; padding-top: 20px; border-top: 1px solid #edf1f7; }
.detail-section h3 { display: flex; align-items: center; gap: 8px; margin: 0 0 13px; color: #253b6e; font-size: 14px; }
.detail-section > p { margin: 0 0 15px; color: #71809a; font-size: 12px; line-height: 1.7; }
.overview-grid { display: grid; grid-template-columns: repeat(2, minmax(0,1fr)); gap: 10px; }
.overview-grid > div { display: flex; flex-direction: column; gap: 5px; padding: 12px; border-radius: 9px; background: #f7f9fd; }
.overview-grid span { color: #9aa7ba; font-size: 10px; }
.overview-grid strong { color: #34496e; font-size: 12px; }
.people-list { display: flex; flex-direction: column; gap: 9px; }
.person-row { display: flex; align-items: center; gap: 10px; padding: 9px 10px; border: 1px solid #edf1f7; border-radius: 10px; }
.person-info { display: flex; min-width: 0; flex-direction: column; gap: 3px; }
.person-info strong { color: #34496e; font-size: 11px; }
.person-info span { color: #9aa7ba; font-size: 10px; }
.person-role { margin-left: auto; color: #5476bd; font-size: 10px; font-weight: 700; }
.muted-text { color: #9aa7ba; font-size: 11px; }
.phase-list { display: flex; flex-direction: column; gap: 9px; }
.phase-row { display: flex; align-items: center; gap: 10px; color: #526784; font-size: 11px; }
.phase-index { display: grid; width: 25px; height: 25px; place-items: center; border-radius: 50%; color: #8795ab; background: #edf1f7; font-size: 10px; font-weight: 800; }
.phase-index.done { color: white; background: #159b75; }
.current-label { color: #4f7fe8; font-size: 10px; font-weight: 800; }
.upcoming-label { color: #a5afbf; font-size: 10px; }
.dialog-actions { justify-content: flex-end; gap: 8px; padding: 12px 24px 20px !important; }

@media (max-width: 900px) {
  .page-container { padding: 28px 22px; }
  .project-grid { grid-template-columns: 1fr; }
}
@media (max-width: 620px) {
  .page-container { padding: 23px 13px; }
  .page-header { align-items: flex-start; flex-direction: column; }
  .refresh-button { align-self: flex-end; }
  .summary-grid { grid-template-columns: 1fr; gap: 10px; }
  .summary-card { min-height: 90px; }
  .projects-panel { padding: 16px; }
  .panel-heading { align-items: flex-start; flex-direction: column; }
  .filters { flex-direction: column; }
  .search-box, .filter-select { width: 100%; min-height: 43px; }
  .overview-grid { grid-template-columns: 1fr; }
  .dialog-header { padding: 19px 18px 14px; }
  .dialog-content { padding: 17px 18px !important; }
  .dialog-actions { flex-wrap: wrap; padding: 10px 18px 17px !important; }
  .dialog-actions .v-btn { flex: 1 1 auto; }
  .panel-footer, .page-footer { align-items: flex-start; flex-direction: column; }
}


/* =========================================================
   INSTRUCTOR DASHBOARD THEME
   Shared background, palette, cards and typography
   ========================================================= */
.bg-mesh {
  position: absolute;
  inset: 0;
  z-index: -1;
  overflow: hidden;
  pointer-events: none;
}
.blob {
  position: absolute;
  border-radius: 50%;
  filter: blur(80px);
  opacity: .45;
  animation: blobFloat 12s ease-in-out infinite alternate;
}
.blob-1 {
  width: 520px; height: 520px;
  background: radial-gradient(circle, #c7d2fe, #a5b4fc);
  top: -120px; right: -80px;
}
.blob-2 {
  width: 400px; height: 400px;
  background: radial-gradient(circle, #fecdd3, #fda4af);
  bottom: -60px; left: -100px;
  animation-delay: 3s;
}
.blob-3 {
  width: 300px; height: 300px;
  background: radial-gradient(circle, #bbf7d0, #86efac);
  top: 30%; left: 20%;
  animation-delay: 6s;
}
.blob-4 {
  width: 350px; height: 350px;
  background: radial-gradient(circle, #e0e7ff, #c7d2fe);
  bottom: 10%; right: 15%;
  animation-delay: 2s;
}
@keyframes blobFloat {
  0% { transform: translate(0, 0) scale(1); }
  33% { transform: translate(20px, -25px) scale(1.04); }
  66% { transform: translate(-15px, 15px) scale(.97); }
  100% { transform: translate(10px, -10px) scale(1.02); }
}
.page-container {
  position: relative;
  z-index: 1;
  width: min(100%, 1600px);
  margin: 0 auto;
  padding: 42px 32px 56px;
}
.page-header h1 {
  color: #17233d;
  font-size: clamp(30px, 3vw, 38px);
  font-weight: 800;
  letter-spacing: -.7px;
}
.eyebrow { color: #667eea; }
.eyebrow-line { background: #667eea; }
.page-subtitle { color: #8290aa; font-size: 15px; }
.refresh-button {
  border-radius: 10px;
  background: #263d70;
  box-shadow: 0 6px 16px rgba(38, 61, 112, .14);
  font-size: 14px;
  transition: .2s ease;
}
.refresh-button:hover:not(:disabled) {
  background: #36558f;
  transform: translateY(-1px);
}
.summary-card {
  min-height: 106px;
  padding: 20px;
  border: 1px solid rgba(226, 233, 248, .9);
  border-radius: 18px;
  box-shadow: 0 8px 24px rgba(36, 59, 104, .06);
  transition: transform .2s ease, box-shadow .2s ease;
}
.summary-card:hover {
  transform: translateY(-2px);
  box-shadow: 0 12px 28px rgba(36, 59, 104, .09);
}
.summary-card:nth-child(1) { background: linear-gradient(120deg, #e7f0ff, #f5f8ff); }
.summary-card:nth-child(2) { background: linear-gradient(120deg, #f0eaff, #faf7ff); }
.summary-card:nth-child(3) { background: linear-gradient(120deg, #e5f8f2, #f5fffb); }
.summary-icon {
  width: 58px; height: 58px; flex: 0 0 58px;
  border-radius: 50%;
  background: rgba(255,255,255,.75);
}
.summary-icon.blue { color: #2468e8; background: rgba(255,255,255,.78); }
.summary-icon.sky { color: #8654df; background: rgba(255,255,255,.78); }
.summary-icon.green { color: #169b72; background: rgba(255,255,255,.78); }
.summary-card span { color: #52617c; font-size: 14px; }
.summary-card strong { color: #17233d; font-size: 30px; }
.summary-card small { color: #8290aa; font-size: 12px; }
.projects-panel {
  padding: 24px;
  border: 1px solid #e4eaf5;
  border-radius: 18px;
  background: rgba(255,255,255,.94);
  box-shadow: 0 8px 25px rgba(36, 59, 104, .06);
  backdrop-filter: blur(8px);
}
.heading-left h2 { color: #1b2b4a; font-size: 22px; }
.heading-left p { color: #8a97ad; font-size: 14px; }
.heading-icon {
  width: 42px; height: 42px;
  border-radius: 12px;
  color: #286ce5; background: #edf4ff;
}
.project-count { color: #286ce5; background: #edf4ff; font-size: 12px; }
.search-box, .filter-select {
  min-height: 40px;
  border-color: #dce4f1;
  border-radius: 9px;
  background: #fff;
  color: #4b5b77;
  font-size: 13px;
}
.search-box input { font-size: 13px; }
.search-box:focus-within {
  border-color: #7c91ed;
  box-shadow: 0 0 0 3px rgba(79,127,232,.1);
}
.project-card {
  border-color: #e4eaf5;
  border-radius: 16px;
  background: rgba(255,255,255,.96);
  box-shadow: 0 5px 18px rgba(36, 59, 104, .035);
}
.project-card:hover {
  border-color: #bfd0f2;
  box-shadow: 0 10px 26px rgba(36, 59, 104, .09);
}
.project-avatar { border-radius: 12px; color: #286ce5; background: #edf4ff; }
.project-name { color: #1b2b4a; }
.project-thai-name { color: #7787a0; }
.project-description { color: #8491a8; }
.year-chip { color: #5476bd; background: #f0f4fc; }
.fact { color: #7889a4; }
.phase-block { background: #f7f9fe; }
.phase-heading strong { color: #526784; }
.phase-dot.completed { background: #4f7fe8; }
.view-button {
  border-radius: 9px;
  background: #263d70;
  transition: .2s ease;
}
.view-button:hover { background: #4269b5; }
.panel-footer {
  border-top-color: #edf1f7;
  color: #71809a;
  font-size: 12px;
}
.panel-footer button { color: #286ce5; font-size: 12px; }
.page-footer { color: #8995a9; font-size: 11px; }
@media (max-width: 900px) {
  .page-container { padding: 28px 22px 44px; }
}
@media (max-width: 620px) {
  .page-container { padding: 25px 14px 40px; }
  .summary-card { min-height: 90px; padding: 15px; }
  .summary-icon { width: 48px; height: 48px; flex-basis: 48px; }
  .projects-panel { padding: 16px; }
}
@media (prefers-reduced-motion: reduce) {
  .blob { animation: none; }
  .summary-card, .project-card, .refresh-button, .view-button { transition: none; }
}

</style>
