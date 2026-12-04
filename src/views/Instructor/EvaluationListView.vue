<template>
  <div class="evaluation-page">
    <InstructorAppBar />

    <main class="page-container">
      <!-- Header -->
      <section class="page-header">
        <div>
          <div class="breadcrumb">
            <span>{{ tx("instructor") }}</span>
            <v-icon size="14">mdi-chevron-right</v-icon>
            <strong>{{ tx("evaluations") }}</strong>
          </div>
          <div class="eyebrow">
            <span class="eyebrow-dot"></span>
            {{ tx("workspace") }}
          </div>
          <h1>{{ tx("title") }}</h1>
          <p class="header-description">
            {{ tx("subtitle") }}
          </p>
        </div>

        <button class="refresh-button" type="button" @click="loadTasks" :disabled="loading">
          <v-icon size="18" :class="{ spinning: loading }">mdi-refresh</v-icon>
          {{ loading ? tx('loading') : tx('refresh') }}
        </button>
      </section>

      <!-- Summary -->
      <section class="summary-grid">
        <article class="summary-card summary-total">
          <div class="summary-icon blue"><v-icon size="23">mdi-clipboard-list-outline</v-icon></div>
          <div class="summary-copy">
            <span>{{ tx("total") }}</span>
            <strong>{{ tasks.length }}</strong>
            <small>{{ tx("totalHint") }}</small>
          </div>
        </article>

        <article class="summary-card summary-pending">
          <div class="summary-icon amber"><v-icon size="23">mdi-clock-outline</v-icon></div>
          <div class="summary-copy">
            <span>{{ tx("pending") }}</span>
            <strong>{{ pendingCount }}</strong>
            <small>{{ tx("pendingHint") }}</small>
          </div>
        </article>

        <article class="summary-card summary-completed">
          <div class="summary-icon green"><v-icon size="23">mdi-check-circle-outline</v-icon></div>
          <div class="summary-copy">
            <span>{{ tx("completed") }}</span>
            <strong>{{ completedCount }}</strong>
            <small>{{ tx("completedHint") }}</small>
          </div>
        </article>
      </section>

      <!-- Tasks panel -->
      <section class="tasks-panel">
        <div class="panel-heading">
          <div class="heading-left">
            <div class="heading-icon"><v-icon size="23">mdi-file-document-check-outline</v-icon></div>
            <div>
              <h2>{{ tx("taskList") }}</h2>
              <p>{{ tx("taskListHint") }}</p>
            </div>
          </div>
          <span class="task-count">{{ filteredTasks.length }} {{ tx("items") }}</span>
        </div>

        <div class="toolbar">
          <label class="search-box">
            <v-icon size="19">mdi-magnify</v-icon>
            <input v-model.trim="search" type="search"  :placeholder="tx('searchPlaceholder')" />
            <button v-if="search" type="button" class="clear-btn" @click="search = ''"  :aria-label="tx('clearSearch')">
              <v-icon size="16">mdi-close</v-icon>
            </button>
          </label>

          <select v-model="roleFilter" class="filter-select"  :aria-label="tx('filterRole')">
            <option value="all">{{ tx("allRoles") }}</option>
            <option value="advisor">Advisor</option>
            <option value="committee">Committee</option>
          </select>

          <select v-model="statusFilter" class="filter-select" :aria-label="tx('filterStatus')">
            <option value="all">{{ tx("allStatuses") }}</option>
            <option value="pending">{{ tx("pending") }}</option>
            <option value="completed">{{ tx("completed") }}</option>
          </select>
        </div>

        <div v-if="errorMessage" class="state-box error-box">
          <v-icon size="24">mdi-alert-circle-outline</v-icon>
          <div>
            <strong>{{ tx("loadFailed") }}</strong>
            <p>{{ errorMessage }}</p>
          </div>
          <button type="button" @click="loadTasks">{{ tx("tryAgain") }}</button>
        </div>

        <div v-else-if="loading" class="state-box">
          <v-progress-circular indeterminate color="#4F7FE8" size="34" />
          <p>{{ tx("loadingAssigned") }}</p>
        </div>

        <div v-else-if="filteredTasks.length === 0" class="state-box empty-state">
          <div class="empty-icon"><v-icon size="38">mdi-clipboard-text-search-outline</v-icon></div>
          <h3>{{ tasks.length ? tx('noFilterMatch') : tx('noTasks') }}</h3>
          <p>
            {{ tasks.length
              ? tx('changeFilters')
              : tx('emptyDescription') }}
          </p>
          <button v-if="search || roleFilter !== 'all' || statusFilter !== 'all'" class="reset-button" @click="resetFilters">
            {{ tx("resetFilters") }}
          </button>
        </div>

        <div v-else class="task-list">
          <article v-for="task in filteredTasks" :key="task.key" class="task-card">
            <div class="task-main">
              <div class="task-file-icon" :class="task.role">
                <v-icon size="23">{{ task.phase === 'finalPresentation' ? 'mdi-presentation' : 'mdi-file-pdf-box' }}</v-icon>
              </div>

              <div class="task-content">
                <div class="task-title-row">
                  <h3>{{ task.project.projectNameEN || task.project.projectNameTH || 'Untitled Project' }}</h3>
                  <span class="status-pill" :class="task.completed ? 'completed' : 'pending'">
                    <v-icon size="14">{{ task.completed ? 'mdi-check-circle' : 'mdi-clock-outline' }}</v-icon>
                    {{ task.completed ? tx('completed') : tx('pending') }}
                  </span>
                </div>

                <p class="project-thai">{{ task.project.projectNameTH || '' }}</p>

                <div class="task-meta">
                  <span><v-icon size="15">mdi-layers-outline</v-icon>{{ task.phaseLabel }}</span>
                  <span><v-icon size="17">mdi-calendar-outline</v-icon>{{ tx("academicYear") }} {{ task.project.academicYear || '-' }}</span>
                  <span><v-icon size="15">mdi-file-document-outline</v-icon>{{ task.documentName }}</span>
                </div>

                <div class="task-bottom">
                  <span class="role-pill" :class="task.role">
                    <v-icon size="14">{{ task.role === 'advisor' ? 'mdi-account-star-outline' : 'mdi-account-group-outline' }}</v-icon>
                    {{ task.role === 'advisor' ? 'Advisor' : 'Committee' }}
                  </span>
                  <span v-if="task.completed" class="score-result">
                    {{ tx("givenScore") }} <strong>{{ task.myEvaluation.score }} / {{ task.myEvaluation.maxScore }}</strong>
                  </span>
                  <span v-else class="score-hint">{{ tx("maxScore") }} {{ task.maxScore }}</span>
                </div>
              </div>
            </div>

            <div class="task-action">
              <button type="button" class="evaluate-button" @click="openEvaluation(task.project)">
                {{ task.completed ? tx('editScore') : tx('startEvaluation') }}
                <v-icon size="17">mdi-arrow-right</v-icon>
              </button>
              <small v-if="task.submission?.currentVersion">Version {{ task.submission.currentVersion }}</small>
            </div>
          </article>
        </div>

        <div v-if="!loading && !errorMessage && tasks.length" class="panel-footer">
          <span>{{ tx("showing") }} {{ filteredTasks.length }} {{ tx("of") }} {{ tasks.length }} {{ tx("evaluationItems") }}</span>
          <button type="button" @click="loadTasks" :disabled="loading">
            <v-icon size="16">mdi-refresh</v-icon>
            {{ tx("refreshList") }}
          </button>
        </div>
      </section>

      <footer class="page-footer">
        <span>Senior Project Management System</span>
        <span>{{ tx("workspace") }}</span>
      </footer>
    </main>
  </div>
</template>

<script setup>
import { computed, inject, onMounted, ref } from 'vue'
import { getProjectPhases, PHASE_LABELS, getPhaseMaxScore } from '../../utils/projectPhases.js'
import { useRouter } from 'vue-router'
import InstructorAppBar from '@/components/appbar/InstructorAppBar.vue'

const router = useRouter()

// ใช้ languageState ชุดเดียวกับปุ่ม EN/TH ของทั้งระบบ
// languageState ถูก provide ไว้จาก i18n plugin ใน main.js
const sharedLanguageState = inject('languageState', null)
const locale = computed(() => {
  if (sharedLanguageState?.locale) return sharedLanguageState.locale
  try {
    return localStorage.getItem('app_language') || 'en'
  } catch {
    return 'en'
  }
})

const translations = {
  th: {
    instructor: 'อาจารย์',
    evaluations: 'การประเมิน',
    workspace: 'พื้นที่ทำงานการประเมิน',
    title: 'ศูนย์ประเมินโครงงาน',
    subtitle: 'ตรวจเอกสารและประเมินคะแนนของโครงการที่ได้รับมอบหมาย',
    loading: 'กำลังโหลด...',
    refresh: 'รีเฟรชข้อมูล',
    total: 'ทั้งหมด',
    totalHint: 'รายการประเมินทั้งหมด',
    pending: 'รอประเมิน',
    pendingHint: 'เอกสารที่ยังไม่ได้ส่งคะแนน',
    completed: 'ประเมินแล้ว',
    completedHint: 'รายการที่บันทึกคะแนนแล้ว',
    taskList: 'รายการประเมิน',
    taskListHint: 'เลือกเอกสารที่ต้องการตรวจและให้คะแนน',
    items: 'รายการ',
    searchPlaceholder: 'ค้นหาชื่อโครงการหรือเอกสาร...',
    clearSearch: 'ล้างคำค้น',
    filterRole: 'กรองตามบทบาท',
    filterStatus: 'กรองตามสถานะ',
    allRoles: 'ทุกบทบาท',
    allStatuses: 'ทุกสถานะ',
    loadFailed: 'โหลดรายการประเมินไม่สำเร็จ',
    tryAgain: 'ลองอีกครั้ง',
    loadingAssigned: 'กำลังโหลดรายการเอกสารที่ได้รับมอบหมาย...',
    noFilterMatch: 'ไม่พบรายการที่ตรงกับตัวกรอง',
    noTasks: 'ยังไม่มีเอกสารที่รอประเมิน',
    changeFilters: 'ลองเปลี่ยนคำค้นหา บทบาท หรือสถานะ',
    emptyDescription: 'เมื่อมีเอกสารหรือขั้นตอนที่พร้อมประเมิน รายการจะปรากฏที่หน้านี้',
    resetFilters: 'ล้างตัวกรอง',
    academicYear: 'ปีการศึกษา',
    givenScore: 'คะแนนที่ให้:',
    maxScore: 'เกณฑ์คะแนนเต็ม',
    editScore: 'ดู / แก้ไขคะแนน',
    startEvaluation: 'เริ่มประเมิน',
    showing: 'แสดง',
    of: 'จาก',
    evaluationItems: 'รายการประเมิน',
    refreshList: 'รีเฟรชรายการ'
  },
  en: {
    instructor: 'Instructor',
    evaluations: 'Evaluations',
    workspace: 'EVALUATION WORKSPACE',
    title: 'Evaluation Center',
    subtitle: 'Review documents and score the projects assigned to you.',
    loading: 'Loading...',
    refresh: 'Refresh',
    total: 'Total',
    totalHint: 'All evaluation items',
    pending: 'Pending',
    pendingHint: 'Documents waiting for your score',
    completed: 'Completed',
    completedHint: 'Items with saved scores',
    taskList: 'Evaluation Items',
    taskListHint: 'Select a submitted document to review and score.',
    items: 'items',
    searchPlaceholder: 'Search project or document...',
    clearSearch: 'Clear search',
    filterRole: 'Filter by role',
    filterStatus: 'Filter by status',
    allRoles: 'All roles',
    allStatuses: 'All statuses',
    loadFailed: 'Unable to load evaluation items',
    tryAgain: 'Try again',
    loadingAssigned: 'Loading your assigned documents...',
    noFilterMatch: 'No items match your filters',
    noTasks: 'No documents are waiting for evaluation',
    changeFilters: 'Try changing your search, role, or status.',
    emptyDescription: 'Submitted documents that are ready for evaluation will appear here.',
    resetFilters: 'Clear filters',
    academicYear: 'Academic Year',
    givenScore: 'Score:',
    maxScore: 'Maximum score:',
    editScore: 'View / Edit Score',
    startEvaluation: 'Start Evaluation',
    showing: 'Showing',
    of: 'of',
    evaluationItems: 'evaluation items',
    refreshList: 'Refresh list'
  }
}

function tx(key) {
  const language = locale.value === 'th' ? 'th' : 'en'
  return translations[language][key] || translations.en[key] || key
}
const API_BASE_URL = (
  import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000/api'
).replace(/\/$/, '')

const currentUser = ref(null)
const projects = ref([])
const tasks = ref([])
const loading = ref(false)
const errorMessage = ref('')
const search = ref('')
const roleFilter = ref('all')
const statusFilter = ref('all')


function authToken() {
  return localStorage.getItem('auth_token')
}

async function apiRequest(path) {
  const response = await fetch(`${API_BASE_URL}${path}`, {
    headers: {
      ...(authToken() ? { Authorization: `Bearer ${authToken()}` } : {})
    }
  })

  const data = await response.json().catch(() => ({}))
  if (!response.ok) throw new Error(data.message || `Request failed (${response.status})`)
  return data
}

function idOf(value) {
  if (!value) return ''
  return String(typeof value === 'object' ? value._id || value.id || '' : value)
}

const myId = computed(() => idOf(
  currentUser.value?._id || currentUser.value?.id || currentUser.value?.userId
))

function assignedRoles(project) {
  const id = myId.value
  if (!id) return []

  const isAdvisor = [project.advisor, project.coAdvisor].some(person => idOf(person) === id)
  const isCommittee = Array.isArray(project.committee) &&
    project.committee.some(person => idOf(person) === id)

  // Backend review controller selects Advisor rubric first if the same account
  // is assigned as both Advisor and Committee on one project.
  if (isAdvisor) return ['advisor']
  if (isCommittee) return ['committee']
  return []
}

function latestVersion(submission) {
  if (!submission) return null
  return (submission.versions || []).find(
    version => Number(version.version) === Number(submission.currentVersion)
  ) || submission.versions?.[submission.versions.length - 1] || null
}

function getMyEvaluation(submission) {
  const version = latestVersion(submission)
  if (!version || !myId.value) return null

  return (version.evaluations || []).find(item => {
    const evaluatorId = idOf(item.evaluator)
    return evaluatorId === myId.value
  }) || null
}

function buildTasks(project, submissions) {
  const roles = assignedRoles(project)
  if (!roles.length) return []

  const role = roles[0]
  const result = []

  for (const phaseValue of getProjectPhases(project)) {
    const phase = { value: phaseValue, label: PHASE_LABELS[phaseValue] || phaseValue }
    const maxScore = getPhaseMaxScore(project, phase.value, role)
    if (!maxScore) continue

    const submission = submissions.find(item => item.phase === phase.value)
    if (!submission) continue

    const version = latestVersion(submission)
    if (!version) continue

    const myEvaluation = getMyEvaluation(submission)
    const documentName =
      version.file?.fileName ||
      version.title ||
      (phase.value === 'finalPresentation' ? 'Presentation link / submission' : `${phase.label} submission`)

    result.push({
      key: `${idOf(project)}-${phase.value}-${role}`,
      project,
      submission,
      phase: phase.value,
      phaseLabel: phase.label,
      role,
      maxScore,
      documentName,
      completed: Boolean(myEvaluation),
      myEvaluation
    })
  }

  return result
}

const pendingCount = computed(() => tasks.value.filter(task => !task.completed).length)
const completedCount = computed(() => tasks.value.filter(task => task.completed).length)

const filteredTasks = computed(() => {
  const keyword = search.value.toLowerCase()
  return tasks.value.filter(task => {
    const haystack = [
      task.project.projectNameEN,
      task.project.projectNameTH,
      task.documentName,
      task.phaseLabel
    ].filter(Boolean).join(' ').toLowerCase()

    const matchesSearch = !keyword || haystack.includes(keyword)
    const matchesRole = roleFilter.value === 'all' || task.role === roleFilter.value
    const matchesStatus = statusFilter.value === 'all' ||
      (statusFilter.value === 'completed' ? task.completed : !task.completed)

    return matchesSearch && matchesRole && matchesStatus
  })
})

function resetFilters() {
  search.value = ''
  roleFilter.value = 'all'
  statusFilter.value = 'all'
}

function openEvaluation(project) {
  const projectId = idOf(project)
  if (!projectId) {
    errorMessage.value = 'ไม่พบรหัสโครงการ'
    return
  }

  router.push({
    name: 'instructor-evaluation-detail',
    params: { projectId }
  })
}

async function loadTasks() {
  loading.value = true
  errorMessage.value = ''

  try {
    const [meResult, projectResult] = await Promise.all([
      apiRequest('/auth/me'),
      apiRequest('/projects')
    ])

    currentUser.value = meResult.user || meResult.data || meResult
    const projectData = projectResult.data || projectResult.projects || []
    projects.value = Array.isArray(projectData) ? projectData : []

    if (!myId.value) throw new Error('ไม่พบรหัสผู้ใช้งาน กรุณาเข้าสู่ระบบใหม่')

    const assigned = projects.value.filter(project => assignedRoles(project).length > 0)

    const submissionResults = await Promise.all(
      assigned.map(async project => {
        try {
          const response = await apiRequest(`/submissions/project/${encodeURIComponent(idOf(project))}`)
          const data = response.data || response.submissions || []
          return {
            project,
            submissions: Array.isArray(data) ? data : [],
            error: ''
          }
        } catch (error) {
          return { project, submissions: [], error: error.message || 'โหลด Submission ไม่สำเร็จ' }
        }
      })
    )

    const nextTasks = []
    const failedProjects = []

    for (const item of submissionResults) {
      if (item.error) {
        failedProjects.push(item.project.projectNameEN || item.project.projectNameTH || idOf(item.project))
        continue
      }
      nextTasks.push(...buildTasks(item.project, item.submissions))
    }

    tasks.value = nextTasks

    if (failedProjects.length) {
      errorMessage.value = `โหลดรายการเอกสารไม่สำเร็จ ${failedProjects.length} โครงการ: ${failedProjects.join(', ')}`
    }
  } catch (error) {
    console.error('Load evaluation tasks error:', error)
    errorMessage.value = error.message || 'ไม่สามารถโหลดรายการประเมินได้'
    tasks.value = []
  } finally {
    loading.value = false
  }
}

onMounted(loadTasks)
</script>

<style scoped>
* { box-sizing: border-box; }

.evaluation-page {
  min-height: 100vh;
  color: #1d2b49;
  background:
    radial-gradient(circle at 12% 8%, rgba(199, 210, 254, .30), transparent 28%),
    radial-gradient(circle at 88% 15%, rgba(224, 231, 255, .65), transparent 30%),
    radial-gradient(circle at 18% 90%, rgba(254, 205, 211, .25), transparent 28%),
    #f7f8ff;
  font-family: 'Plus Jakarta Sans', Inter, 'Segoe UI', sans-serif;
}

.page-container {
  width: min(1500px, 100%);
  margin: 0 auto;
  padding: 34px 38px 28px;
}

.page-header {
  display: flex;
  justify-content: space-between;
  align-items: flex-end;
  gap: 22px;
  margin-bottom: 25px;
}

.breadcrumb {
  display: flex;
  align-items: center;
  gap: 7px;
  margin-bottom: 17px;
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
  font-size: 10px;
  font-weight: 800;
  letter-spacing: 1.5px;
}
.eyebrow-dot {
  width: 7px;
  height: 7px;
  border-radius: 50%;
  background: #4f7fe8;
}
.page-header h1 {
  margin: 0;
  color: #253b6e;
  font-size: clamp(28px, 3vw, 38px);
  font-weight: 800;
  letter-spacing: -1px;
}
.header-description {
  margin: 8px 0 0;
  color: #8997af;
  font-size: 14px;
}

.refresh-button {
  display: inline-flex;
  align-items: center;
  gap: 9px;
  padding: 12px 17px;
  border: 0;
  border-radius: 10px;
  color: #fff;
  background: #253b6e;
  font-size: 12px;
  font-weight: 700;
  cursor: pointer;
}
.refresh-button:disabled { opacity: .6; cursor: wait; }
.spinning { animation: spin 1s linear infinite; }
@keyframes spin { to { transform: rotate(360deg); } }

.summary-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 16px;
  margin-bottom: 23px;
}
.summary-card {
  display: flex;
  align-items: center;
  gap: 15px;
  min-height: 112px;
  padding: 19px 21px;
  border: 1px solid #e4eaf5;
  border-radius: 16px;
  background: rgba(255,255,255,.92);
  box-shadow: 0 7px 24px rgba(37,59,110,.045);
}
.summary-icon {
  display: grid;
  width: 48px;
  height: 48px;
  flex: 0 0 48px;
  place-items: center;
  border-radius: 14px;
}
.summary-icon.blue { color: #3976e8; background: #edf3ff; }
.summary-icon.amber { color: #d68a19; background: #fff5e5; }
.summary-icon.green { color: #169b75; background: #e9f8f2; }
.summary-copy { display: flex; flex-direction: column; gap: 2px; }
.summary-copy span { color: #8795ab; font-size: 12px; font-weight: 700; }
.summary-copy strong { color: #253b6e; font-size: 27px; line-height: 1.2; font-weight: 800; }
.summary-copy small { color: #a1adbf; font-size: 10px; }

.tasks-panel {
  padding: 25px;
  border: 1px solid #e3eaf5;
  border-radius: 19px;
  background: rgba(255,255,255,.94);
  box-shadow: 0 9px 30px rgba(37,59,110,.045);
}
.panel-heading {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 15px;
  margin-bottom: 21px;
}
.heading-left { display: flex; align-items: center; gap: 13px; }
.heading-icon {
  display: grid;
  width: 45px;
  height: 45px;
  flex: 0 0 45px;
  place-items: center;
  border-radius: 13px;
  color: #3976e8;
  background: #edf3ff;
}
.panel-heading h2 { margin: 0; color: #253b6e; font-size: 19px; font-weight: 800; }
.panel-heading p { margin: 4px 0 0; color: #97a4b8; font-size: 12px; }
.task-count {
  padding: 8px 13px;
  border-radius: 30px;
  color: #4774ce;
  background: #edf3ff;
  font-size: 11px;
  font-weight: 800;
  white-space: nowrap;
}

.toolbar { display: flex; flex-wrap: wrap; gap: 10px; margin-bottom: 19px; }
.search-box {
  display: flex;
  align-items: center;
  gap: 9px;
  width: min(470px, 100%);
  min-height: 43px;
  padding: 0 12px;
  border: 1px solid #dfe7f3;
  border-radius: 10px;
  color: #91a0b8;
  background: #fff;
}
.search-box:focus-within { border-color: #83a3ed; box-shadow: 0 0 0 3px rgba(79,127,232,.08); }
.search-box input { width: 100%; min-width: 0; border: 0; outline: 0; color: #253b6e; background: transparent; font: inherit; font-size: 12px; }
.search-box input::placeholder { color: #a2adbd; }
.clear-btn { display: grid; width: 25px; height: 25px; place-items: center; border: 0; border-radius: 50%; color: #8291a9; background: #f0f3f8; cursor: pointer; }
.filter-select {
  min-width: 145px;
  min-height: 43px;
  padding: 0 12px;
  border: 1px solid #dfe7f3;
  border-radius: 10px;
  outline: none;
  color: #586b89;
  background: #fff;
  font: inherit;
  font-size: 12px;
  cursor: pointer;
}

.task-list { display: flex; flex-direction: column; gap: 12px; }
.task-card {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 20px;
  padding: 17px 18px;
  border: 1px solid #e7edf6;
  border-radius: 14px;
  background: #fff;
  transition: border-color .18s ease, box-shadow .18s ease, transform .18s ease;
}
.task-card:hover { border-color: #c8d7f5; box-shadow: 0 7px 20px rgba(37,59,110,.055); transform: translateY(-1px); }
.task-main { display: flex; align-items: flex-start; gap: 14px; min-width: 0; flex: 1; }
.task-file-icon {
  display: grid;
  width: 46px;
  height: 46px;
  flex: 0 0 46px;
  place-items: center;
  border-radius: 13px;
}
.task-file-icon.advisor { color: #3976e8; background: #edf3ff; }
.task-file-icon.committee { color: #169b75; background: #e9f8f2; }
.task-content { min-width: 0; flex: 1; }
.task-title-row { display: flex; align-items: center; flex-wrap: wrap; gap: 9px; }
.task-title-row h3 { margin: 0; color: #253b6e; font-size: 15px; font-weight: 800; overflow-wrap: anywhere; }
.project-thai { margin: 3px 0 9px; color: #8291a9; font-size: 11px; }
.status-pill, .role-pill { display: inline-flex; align-items: center; gap: 5px; width: fit-content; padding: 5px 9px; border-radius: 30px; font-size: 10px; font-weight: 800; white-space: nowrap; }
.status-pill.pending { color: #b97712; background: #fff4df; }
.status-pill.completed { color: #168765; background: #eaf8f2; }
.task-meta { display: flex; flex-wrap: wrap; gap: 13px; color: #8190a8; font-size: 11px; }
.task-meta span { display: inline-flex; align-items: center; gap: 5px; }
.task-bottom { display: flex; align-items: center; flex-wrap: wrap; gap: 10px; margin-top: 11px; }
.role-pill.advisor { color: #356bc5; background: #edf3ff; }
.role-pill.committee { color: #168765; background: #eaf8f2; }
.score-result, .score-hint { color: #8997ad; font-size: 11px; }
.score-result strong { color: #253b6e; }
.task-action { display: flex; flex-direction: column; align-items: flex-end; gap: 6px; flex: 0 0 auto; }
.evaluate-button {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 9px;
  min-height: 40px;
  padding: 0 14px;
  border: 0;
  border-radius: 9px;
  color: #fff;
  background: #253b6e;
  font-size: 11px;
  font-weight: 800;
  cursor: pointer;
  transition: .18s ease;
}
.evaluate-button:hover { background: #3f65b2; transform: translateY(-1px); }
.task-action small { color: #a0adbf; font-size: 10px; }

.state-box {
  display: flex;
  align-items: center;
  justify-content: center;
  flex-direction: column;
  gap: 12px;
  min-height: 250px;
  padding: 25px;
  color: #8493aa;
  text-align: center;
}
.state-box p { margin: 0; font-size: 12px; }
.error-box { flex-direction: row; justify-content: flex-start; color: #c34a4a; text-align: left; }
.error-box div { flex: 1; }
.error-box p { margin-top: 4px; color: #a36b6b; }
.error-box button, .reset-button {
  padding: 8px 12px;
  border: 1px solid #dfe7f3;
  border-radius: 8px;
  color: #426dbd;
  background: #fff;
  font-size: 11px;
  font-weight: 700;
  cursor: pointer;
}
.empty-icon {
  display: grid;
  width: 70px;
  height: 70px;
  place-items: center;
  border-radius: 20px;
  color: #7195dc;
  background: #edf3ff;
}
.empty-state h3 { margin: 0; color: #253b6e; font-size: 16px; }
.empty-state p { max-width: 470px; line-height: 1.7; }

.panel-footer {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  margin-top: 17px;
  padding-top: 15px;
  border-top: 1px solid #edf1f7;
  color: #8291a9;
  font-size: 11px;
}
.panel-footer button {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  border: 0;
  color: #3976e8;
  background: transparent;
  font-size: 11px;
  font-weight: 800;
  cursor: pointer;
}
.panel-footer button:disabled { opacity: .5; cursor: wait; }
.page-footer { display: flex; justify-content: space-between; gap: 12px; padding: 16px 2px 0; color: #9aa7bb; font-size: 10px; }

@media (max-width: 900px) {
  .page-container { padding: 27px 22px; }
  .summary-grid { grid-template-columns: 1fr; }
}
@media (max-width: 640px) {
  .page-container { padding: 22px 14px; }
  .page-header { align-items: flex-start; flex-direction: column; }
  .refresh-button { align-self: flex-start; }
  .tasks-panel { padding: 17px 13px; }
  .toolbar { flex-direction: column; }
  .search-box, .filter-select { width: 100%; }
  .task-card { align-items: stretch; flex-direction: column; }
  .task-action { align-items: stretch; }
  .evaluate-button { width: 100%; }
  .panel-footer, .page-footer { align-items: flex-start; flex-direction: column; }
  .error-box { align-items: flex-start; flex-wrap: wrap; }
}


/* Readability improvements: larger typography, controls and spacing */
.evaluation-page {
  font-size: 16px;
  line-height: 1.55;
}

.page-container {
  width: min(1600px, 100%);
  padding: 38px 42px 34px;
}

.breadcrumb { font-size: 14px; }
.eyebrow { font-size: 12px; letter-spacing: 1.6px; }
.page-header h1 { font-size: clamp(34px, 3.2vw, 44px); }
.header-description { font-size: 17px; line-height: 1.65; }

.refresh-button {
  min-height: 48px;
  padding: 13px 20px;
  font-size: 15px;
}

.summary-grid { gap: 18px; margin-bottom: 26px; }
.summary-card {
  min-height: 128px;
  gap: 18px;
  padding: 22px 24px;
  border-radius: 18px;
}
.summary-icon { width: 54px; height: 54px; flex-basis: 54px; }
.summary-copy { gap: 4px; }
.summary-copy span { font-size: 15px; }
.summary-copy strong { font-size: 32px; }
.summary-copy small { font-size: 13px; line-height: 1.5; }

.tasks-panel {
  padding: 30px;
  border-radius: 21px;
}
.panel-heading { margin-bottom: 24px; }
.heading-left { gap: 16px; }
.heading-icon { width: 52px; height: 52px; flex-basis: 52px; }
.panel-heading h2 { font-size: 23px; }
.panel-heading p { font-size: 15px; line-height: 1.5; }
.task-count { padding: 10px 15px; font-size: 14px; }

.toolbar { gap: 12px; margin-bottom: 22px; }
.search-box {
  width: min(560px, 100%);
  min-height: 50px;
  padding: 0 15px;
}
.search-box input { font-size: 15px; }
.search-box input::placeholder { font-size: 15px; }
.clear-btn { width: 30px; height: 30px; }
.filter-select {
  min-width: 165px;
  min-height: 50px;
  padding: 0 14px;
  font-size: 15px;
}

.task-list { gap: 15px; }
.task-card {
  gap: 24px;
  padding: 22px;
  border-radius: 16px;
}
.task-main { gap: 17px; }
.task-file-icon { width: 54px; height: 54px; flex-basis: 54px; }
.task-title-row { gap: 11px; }
.task-title-row h3 { font-size: 19px; line-height: 1.45; }
.project-thai { margin: 5px 0 12px; font-size: 14px; }
.status-pill, .role-pill {
  gap: 6px;
  padding: 7px 11px;
  font-size: 13px;
}
.task-meta { gap: 16px; font-size: 14px; line-height: 1.6; }
.task-meta span { gap: 7px; }
.task-bottom { gap: 12px; margin-top: 14px; }
.score-result, .score-hint { font-size: 14px; }
.evaluate-button {
  min-height: 48px;
  padding: 0 18px;
  font-size: 14px;
}
.task-action small { font-size: 12px; }

.state-box { min-height: 290px; gap: 15px; padding: 30px; }
.state-box p { font-size: 15px; line-height: 1.7; }
.error-box button, .reset-button {
  padding: 10px 15px;
  font-size: 14px;
}
.empty-icon { width: 82px; height: 82px; }
.empty-state h3 { font-size: 20px; }
.empty-state p { max-width: 560px; font-size: 15px; }
.panel-footer { margin-top: 20px; padding-top: 18px; font-size: 14px; }
.panel-footer button { font-size: 14px; }
.page-footer { padding-top: 19px; font-size: 13px; }

@media (max-width: 900px) {
  .page-container { padding: 28px 22px; }
  .summary-grid { grid-template-columns: 1fr; }
}
@media (max-width: 640px) {
  .page-container { padding: 22px 14px; }
  .page-header { align-items: flex-start; flex-direction: column; }
  .refresh-button { align-self: flex-start; }
  .tasks-panel { padding: 20px 15px; }
  .toolbar { flex-direction: column; }
  .search-box, .filter-select { width: 100%; }
  .task-card { align-items: stretch; flex-direction: column; }
  .task-action { align-items: stretch; }
  .evaluate-button { width: 100%; }
  .panel-footer, .page-footer { align-items: flex-start; flex-direction: column; }
  .error-box { align-items: flex-start; flex-wrap: wrap; }
  .page-header h1 { font-size: 32px; }
  .summary-copy small { font-size: 12px; }
}

</style>
