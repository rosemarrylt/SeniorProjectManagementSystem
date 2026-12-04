<template>
  <div class="project-list-wrapper">
    <!-- Filter & Action Card -->
    <v-card class="filter-card rounded-xl mb-4" theme="light" elevation="0">
      <div class="filter-grid">
        <!-- Search -->
        <div class="filter-item filter-search">
          <div class="filter-field-label invisible-label">Search</div>
          <v-text-field
            v-model="search"
            prepend-inner-icon="mdi-magnify"
            placeholder="Search project, student name or student ID"
            variant="outlined"
            density="compact"
            hide-details
            rounded="lg"
            clearable
          />
        </div>

        <!-- Academic Year Selector -->
        <div class="filter-item filter-sm">
          <div class="filter-field-label">Academic Year</div>
          <v-select
            v-model="internalYear"
            :items="academicYearSelectItems"
            item-title="title"
            item-value="value"
            variant="outlined"
            density="compact"
            rounded="lg"
            hide-details
          />
        </div>

        <!-- Department Selector -->
        <div class="filter-item filter-dept">
          <div class="filter-field-label">Department</div>
          <v-select
            v-model="selectedDepartment"
            :items="departmentSelectItems"
            item-title="title"
            item-value="value"
            :menu-props="{ location: 'bottom', maxHeight: 240, offset: 4 }"
            variant="outlined"
            density="compact"
            rounded="lg"
            hide-details
          />
        </div>

        <!-- Semester Selector -->
        <div class="filter-item filter-sm">
          <div class="filter-field-label">Semester</div>
          <v-select
            v-model="selectedSemester"
            :items="semesterSelectItems"
            item-title="title"
            item-value="value"
            variant="outlined"
            density="compact"
            rounded="lg"
            hide-details
          />
        </div>

        <!-- Action Buttons (Refresh & Export) -->
        <div class="filter-item filter-actions d-flex align-center ga-2">
          <div>
            <div class="filter-field-label invisible-label">Refresh</div>
            <v-btn
              class="btn-refresh"
              variant="flat"
              rounded="lg"
              prepend-icon="mdi-refresh"
              :loading="loading"
              @click="loadProjects"
            >
              Refresh
            </v-btn>
          </div>

          <div>
            <div class="filter-field-label invisible-label">Export</div>
            <v-menu location="bottom end">
              <template #activator="{ props: menuProps }">
                <v-btn
                  v-bind="menuProps"
                  class="btn-export"
                  variant="flat"
                  rounded="lg"
                  prepend-icon="mdi-cloud-download-outline"
                  append-icon="mdi-chevron-down"
                  :disabled="!projects.length"
                >
                  Export
                </v-btn>
              </template>
              <v-list density="compact" min-width="250" class="export-menu">
                <v-list-item
                  prepend-icon="mdi-filter-check-outline"
                  title="Current filters"
                  subtitle="Export only the projects currently shown"
                  @click="exportData('filtered')"
                />
                <v-divider />
                <v-list-item
                  prepend-icon="mdi-domain"
                  title="All departments"
                  subtitle="Keep academic year and semester; ignore department and search"
                  @click="exportData('all-departments')"
                />
              </v-list>
            </v-menu>
          </div>
        </div>
      </div>
    </v-card>

    <!-- Error Alert -->
    <v-alert v-if="error" type="error" variant="tonal" rounded="lg" class="mb-4" closable @click:close="error = ''">
      {{ error }}
      <template #append>
        <v-btn size="small" variant="text" @click="loadProjects">Retry</v-btn>
      </template>
    </v-alert>

    <!-- Main Table Card -->
    <v-card class="project-list-card rounded-xl" theme="light" elevation="0">
      <div class="table-wrap">
        <v-data-table
          :headers="headers"
          :items="filteredProjects"
          :loading="loading"
          :items-per-page="10"
          :items-per-page-options="[10, 25, 50]"
          item-value="_id"
          class="project-table w-100"
          no-data-text="No projects found matching your selected filters."
          loading-text="Loading projects..."
          hover
        >
          <template #item.title="{ item }">
            <div class="project-title">
              <div class="title-en">{{ item.projectNameEN || 'Untitled Project' }}</div>
              <div v-if="item.projectNameTH" class="title-th">
                {{ item.projectNameTH }}
              </div>
            </div>
          </template>

          <template #item.department="{ item }">
            <div
              v-if="departmentOf(item) !== '—'"
              class="dept-badge"
              :class="deptBadgeClass(departmentOf(item))"
            >
              <span class="dept-code">{{ deptShortCode(departmentOf(item)) }}</span>
              <span class="dept-name">{{ departmentOf(item) }}</span>
            </div>
            <span v-else class="text-medium-emphasis">—</span>
          </template>

          <template #item.academicYear="{ item }">
            <span class="year-text">{{ item.academicYear || '—' }}</span>
          </template>

          <template #item.semester="{ item }">
            <span class="semester-pill">
              {{ item.semester ? `Semester ${item.semester}` : '—' }}
            </span>
          </template>

          <template #item.totalScore="{ item }">
            <div class="total-score-cell">
              <span v-if="scoreByProject[item._id]?.hasScore" class="score-value">
                {{ scoreByProject[item._id].score }}
              </span>
              <span v-else class="score-empty">—</span>
              <span class="score-max">/100</span>
            </div>
          </template>

          <template #item.members="{ item }">
            <div class="member-badge">
              <v-icon size="15" icon="mdi-account-group-outline" />
              <span>{{ acceptedMembers(item).length }}</span>
            </div>
          </template>

          <template #item.status="{ item }">
            <span class="status-pill" :class="getStatusClass(effectiveStatus(item))">
              <span class="status-dot" />
              {{ formatStatus(effectiveStatus(item)) }}
            </span>
          </template>

          <template #item.actions="{ item }">
            <div class="d-flex justify-center align-center flex-wrap action-buttons">
              <v-btn
                variant="outlined"
                size="small"
                class="btn-action btn-score"
                rounded="lg"
                @click="openScores(item)"
              >
                <v-icon start icon="mdi-chart-box-outline" size="16" />
                Scores
              </v-btn>

              <v-btn
                variant="outlined"
                size="small"
                class="btn-action btn-pdf"
                rounded="lg"
                :loading="openingProposalId === item._id"
                :disabled="!getProposalFileUrl(item)"
                @click="openProposalPdf(item)"
              >
                <v-icon start icon="mdi-file-pdf-box" size="16" />
                PDF
              </v-btn>
            </div>
          </template>
        </v-data-table>
      </div>
    </v-card>
  </div>
</template>

<script setup>
import { computed, onMounted, ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import { projectAPI, submissionAPI, degreeProgramAPI, API_ORIGIN } from '@/services/api'
import * as XLSX from 'xlsx'

const props = defineProps({
  selectedYear: { type: [String, Number], default: '2026' }
})

const emit = defineEmits(['update:selectedYear'])

const router = useRouter()
const search = ref('')
const internalYear = ref(props.selectedYear ? String(props.selectedYear) : null)
const selectedDepartment = ref(null)
const selectedSemester = ref(null)
const scoreByProject = ref({})
const submissionsByProject = ref({})
const loading = ref(false)
const openingProposalId = ref('')
const error = ref('')
const projects = ref([])
const catalogMajors = ref([])

async function loadCatalogMajors() {
  try {
    const response = await degreeProgramAPI.getAll()
    const programs = Array.isArray(response?.programs)
      ? response.programs
      : Array.isArray(response?.data?.programs)
        ? response.data.programs
        : []

    const names = programs
      .filter(program => program?.isActive !== false)
      .flatMap(program => (program.majors || [])
        .filter(major => major?.isActive !== false)
        .map(major => String(major.majorName || '').trim())
      )
      .filter(Boolean)

    catalogMajors.value = [...new Set(names)].sort((a, b) => a.localeCompare(b))
  } catch (err) {
    console.error('Unable to load majors for Project Dashboard:', err)
    catalogMajors.value = []
  }
}

const academicYearOptions = computed(() => {
  const years = new Set(
    projects.value.map(p => p.academicYear).filter(Boolean).map(String)
  )
  if (props.selectedYear) years.add(String(props.selectedYear))
  years.add('2026')
  return [...years].sort((a, b) => Number(b) - Number(a))
})

const academicYearSelectItems = computed(() => [
  { title: 'All Years', value: null },
  ...academicYearOptions.value.map(y => ({ title: y, value: y }))
])

const departmentOptions = computed(() => {
  const projectDepartments = projects.value
    .map(project => departmentOf(project))
    .filter(department => department && department !== '—')

  return [...new Set([...catalogMajors.value, ...projectDepartments])]
    .sort((a, b) => a.localeCompare(b))
})

const departmentSelectItems = computed(() => [
  { title: 'All Departments', value: null },
  ...departmentOptions.value.map(d => ({ title: d, value: d }))
])

const semesterSelectItems = [
  { title: 'All', value: null },
  { title: 'Semester 1', value: 1 },
  { title: 'Semester 2', value: 2 }
]

const headers = [
  { title: 'Project Title', align: 'start', key: 'title', sortable: true, minWidth: '250px' },
  { title: 'Department', align: 'start', key: 'department', sortable: true, minWidth: '210px' },
  { title: 'Year', align: 'center', key: 'academicYear', sortable: true, width: '90px' },
  { title: 'Semester', align: 'center', key: 'semester', sortable: true, width: '125px' },
  { title: 'Total Score', align: 'center', key: 'totalScore', sortable: false, width: '105px' },
  { title: 'Members', align: 'center', key: 'members', sortable: false, width: '95px' },
  { title: 'Status', align: 'center', key: 'status', sortable: true, width: '125px' },
  { title: 'Actions', align: 'center', key: 'actions', sortable: false, minWidth: '210px' }
]

const projectsForYear = computed(() => projects.value.filter(project => {
  if (internalYear.value && String(project.academicYear ?? '') !== String(internalYear.value)) return false
  if (selectedSemester.value && Number(project.semester) !== Number(selectedSemester.value)) return false
  const members = acceptedMembers(project)
  if (selectedDepartment.value && !members.some(m => m.user?.department === selectedDepartment.value)) return false
  return true
}))

const filteredProjects = computed(() => {
  const query = (search.value || '').trim().toLowerCase()
  if (!query) return projectsForYear.value

  return projectsForYear.value.filter(project => {
    const members = acceptedMembers(project)
    const searchable = [
      project.projectNameEN,
      project.projectNameTH,
      project.description,
      project.leader?.firstName,
      project.leader?.lastName,
      project.leader?.studentId,
      ...members.flatMap(member => [
        member.user?.firstName,
        member.user?.lastName,
        member.user?.studentId,
        member.user?.email
      ])
    ].filter(Boolean).join(' ').toLowerCase()

    return searchable.includes(query)
  })
})

function acceptedMembers(project) {
  return (project?.members || []).filter(member => member?.invitationStatus === 'accepted')
}

function departmentOf(project) {
  const member = acceptedMembers(project).find(m => m.user?.department)
  return member?.user?.department || project.leader?.department || '—'
}

function deptShortCode(department) {
  const words = String(department || '').trim().split(/\s+/)
  if (words.length >= 2) return (words[0][0] + words[1][0]).toUpperCase()
  return String(department || '').slice(0, 2).toUpperCase()
}

function deptBadgeClass(department) {
  const name = String(department || '').toLowerCase()
  if (name.includes('software')) return 'dept-purple'
  if (name.includes('information') || name.includes('it')) return 'dept-teal'
  return 'dept-blue'
}

const phaseRules = {
  proposal: { advisor: true, coAdvisor: true, committee: true },
  progress1: { advisor: true, coAdvisor: true, committee: false },
  progress2: { advisor: true, coAdvisor: true, committee: false },
  progress3: { advisor: true, coAdvisor: true, committee: false },
  finalPresentation: { advisor: true, coAdvisor: true, committee: true },
  finalDocumentation: { advisor: true, coAdvisor: true, committee: false }
}

const requiredPhases = Object.keys(phaseRules)

function personId(person) {
  if (!person) return ''
  return String(typeof person === 'object' ? (person._id || person.id || '') : person)
}

function personFullName(person) {
  if (!person) return ''
  if (typeof person === 'string') {
    return person.includes('@') ? person.split('@')[0] : ''
  }
  if (typeof person === 'object' && person.email && String(person.email).includes('@')) {
    return String(person.email).split('@')[0]
  }
  const full = `${person.firstName || ''} ${person.lastName || ''}`.trim()
  return full || person.name || person.fullName || person.username || ''
}

function personEmail(person) {
  if (!person || typeof person !== 'object') return ''
  return person.email || ''
}

function getProjectInstructors(project) {
  const list = []
  const seen = new Set()

  const addInstructor = (person, roleLabel) => {
    const id = personId(person)
    const name = personFullName(person)
    const email = personEmail(person)
    if (!id && !name && !email) return
    const key = `${roleLabel}:${id || email || name}`
    if (seen.has(key)) return
    seen.add(key)
    list.push({
      id,
      role: roleLabel,
      name: name || id,
      email
    })
  }

  if (project?.advisor) addInstructor(project.advisor, 'Advisor')
  if (project?.coAdvisor) addInstructor(project.coAdvisor, 'Co-Advisor')
  if (Array.isArray(project?.committee)) {
    project.committee.forEach(member => addInstructor(member, 'Committee'))
  }

  return list
}

function getInstructorEvaluationSummary(projectId, instructorId) {
  const submissions = submissionsByProject.value[projectId] || []
  if (!instructorId || !submissions.length) {
    return { evaluatedCount: 0, totalScore: 0 }
  }

  let evaluatedCount = 0
  let totalScore = 0

  submissions.forEach(submission => {
    const versions = Array.isArray(submission?.versions) ? submission.versions : []
    const current = versions.find(v => Number(v.version) === Number(submission.currentVersion))
      || versions[versions.length - 1]
    const evaluations = Array.isArray(current?.evaluations) ? current.evaluations : []
    const match = evaluations.find(ev => personId(ev.evaluator) === String(instructorId))
    if (match) {
      evaluatedCount += 1
      totalScore += Number(match.score || 0)
    }
  })

  return { evaluatedCount, totalScore }
}

function isProjectInspectionComplete(project) {
  const submissions = submissionsByProject.value[project?._id]
  if (!Array.isArray(submissions) || !submissions.length) return false

  const advisorId = personId(project?.advisor)
  const coAdvisorId = personId(project?.coAdvisor)
  const committeeIds = Array.isArray(project?.committee)
    ? project.committee.map(personId).filter(Boolean)
    : []

  const submissionByPhase = new Map(
    submissions.map(sub => [String(sub?.phase || ''), sub])
  )

  const phasesToCheck = requiredPhases.filter(phase => {
    const rule = phaseRules[phase]
    return (
      (rule.advisor && advisorId) ||
      (rule.coAdvisor && coAdvisorId) ||
      (rule.committee && committeeIds.length > 0)
    )
  })

  if (!phasesToCheck.length) return false

  return phasesToCheck.every(phase => {
    const submission = submissionByPhase.get(phase)
    if (!submission) return false

    const rule = phaseRules[phase]
    const versions = Array.isArray(submission?.versions) ? submission.versions : []
    const current = versions.find(v => Number(v.version) === Number(submission.currentVersion))
      || versions[versions.length - 1]
    if (!current) return false

    const evaluations = Array.isArray(current?.evaluations) ? current.evaluations : []
    const evaluatedIds = new Set(evaluations.map(ev => personId(ev.evaluator)).filter(Boolean))

    if (rule.advisor && advisorId && !evaluatedIds.has(advisorId)) return false
    if (rule.coAdvisor && coAdvisorId && !evaluatedIds.has(coAdvisorId)) return false
    if (rule.committee && committeeIds.some(id => !evaluatedIds.has(id))) return false

    return true
  })
}

function effectiveStatus(project) {
  if (isProjectInspectionComplete(project)) return 'completed'
  const raw = String(project?.status || '').toLowerCase()
  if (raw === 'completed') return 'pending'
  return project?.status || 'pending'
}

function formatStatus(status) {
  const labels = {
    pending: 'Pending',
    active: 'Active',
    completed: 'Completed',
    rejected: 'Rejected',
    cancelled: 'Cancelled'
  }
  return labels[status] || status || 'Unknown'
}

function getStatusClass(status) {
  return ({
    pending: 'status-pending',
    active: 'status-active',
    completed: 'status-completed',
    rejected: 'status-rejected',
    cancelled: 'status-cancelled'
  })[status] || 'status-cancelled'
}

function extractFileUrlFromSubmission(sub) {
  if (!sub) return ''
  const versions = Array.isArray(sub.versions) ? sub.versions : []
  const currentVersion = versions.find(version => Number(version.version) === Number(sub.currentVersion))
    || versions[versions.length - 1]
  return currentVersion?.file?.fileUrl || sub.file?.fileUrl || sub.fileUrl || ''
}

function getProposalFileUrl(project) {
  const submissions = submissionsByProject.value[project?._id] || []
  const proposal = submissions.find(item => String(item.phase || '').toLowerCase() === 'proposal')
  const proposalUrl = extractFileUrlFromSubmission(proposal)
  if (proposalUrl) return proposalUrl

  const fallbackSub = [...submissions].reverse().find(item => Boolean(extractFileUrlFromSubmission(item)))
  return extractFileUrlFromSubmission(fallbackSub)
}

async function openProposalPdf(project) {
  const fileUrl = getProposalFileUrl(project)
  if (!fileUrl) return

  openingProposalId.value = project._id
  error.value = ''
  let objectUrl = ''

  try {
    const token = localStorage.getItem('auth_token')
    const resolvedUrl = /^https?:\/\//i.test(fileUrl)
      ? fileUrl
      : `${API_ORIGIN}${fileUrl.startsWith('/') ? '' : '/'}${fileUrl}`

    const headers = {}
    const parsedUrl = new URL(resolvedUrl, window.location.origin)
    const originUrl = new URL(API_ORIGIN, window.location.origin)
    if (parsedUrl.origin === originUrl.origin && token) {
      headers.Authorization = `Bearer ${token}`
    }

    const response = await fetch(resolvedUrl, { headers })
    if (!response.ok) {
      throw new Error(`Unable to open PDF (HTTP ${response.status})`)
    }

    const blob = await response.blob()
    objectUrl = URL.createObjectURL(new Blob([blob], { type: 'application/pdf' }))
    const opened = window.open(objectUrl, '_blank', 'noopener')
    if (!opened) {
      const link = document.createElement('a')
      link.href = objectUrl
      link.target = '_blank'
      link.rel = 'noopener'
      link.click()
    }
    setTimeout(() => URL.revokeObjectURL(objectUrl), 60000)
  } catch (err) {
    if (objectUrl) URL.revokeObjectURL(objectUrl)
    error.value = err.message || 'Unable to open PDF.'
  } finally {
    openingProposalId.value = ''
  }
}

function openScores(project) {
  const projectId = String(project?._id || project?.id || '').trim()
  if (!projectId) {
    error.value = 'Project ID not found.'
    return
  }

  const scoreProject = {
    ...project,
    title: project.projectNameEN,
    title_th: project.projectNameTH,
    year: project.academicYear
  }

  router.push({
    name: 'project-score',
    params: { projectId },
    state: { project: JSON.parse(JSON.stringify(scoreProject)) }
  })
}

async function loadScoresForProjects(projectList) {
  const targets = projectList.filter(project => !scoreByProject.value[project._id])
  if (!targets.length) return

  const scoreEntries = await Promise.all(targets.map(async project => {
    try {
      const result = await submissionAPI.getByProject(project._id)
      const submissions = Array.isArray(result?.data)
        ? result.data
        : Array.isArray(result)
          ? result
          : []
      submissionsByProject.value = { ...submissionsByProject.value, [project._id]: submissions }

      let earned = 0
      let hasAnyEvaluation = false

      submissions.forEach(submission => {
        const versions = submission.versions || []
        const current = versions.find(version => Number(version.version) === Number(submission.currentVersion))
          || versions[versions.length - 1]
        const evaluations = current?.evaluations || []
        if (evaluations.length > 0) hasAnyEvaluation = true

        const latestAdvisorEval = evaluations
          .filter(e => e.evaluatorRole === 'advisor' || e.evaluatorRole === 'coAdvisor')
          .sort((a, b) => new Date(b.evaluatedAt || 0) - new Date(a.evaluatedAt || 0))[0]

        const committeeTotal = evaluations
          .filter(e => e.evaluatorRole === 'committee')
          .reduce((sum, e) => sum + Number(e.score || 0), 0)

        earned += committeeTotal + Number(latestAdvisorEval?.score || 0)
      })

      return [project._id, {
        score: hasAnyEvaluation ? earned : null,
        hasScore: hasAnyEvaluation
      }]
    } catch {
      return [project._id, { score: null, hasScore: false }]
    }
  }))

  scoreByProject.value = {
    ...scoreByProject.value,
    ...Object.fromEntries(scoreEntries)
  }
}

async function loadScoresForFiltered() {
  await loadScoresForProjects(projectsForYear.value)
}

async function loadProjects() {
  loading.value = true
  error.value = ''
  scoreByProject.value = {}
  submissionsByProject.value = {}
  try {
    const response = await projectAPI.getAll()
    projects.value = Array.isArray(response?.data)
      ? response.data
      : Array.isArray(response)
        ? response
        : []

    await loadScoresForFiltered()
  } catch (err) {
    error.value = err.message || 'Unable to load projects.'
  } finally {
    loading.value = false
  }
}

async function exportData(exportMode = 'filtered') {
  const exportProjects = exportMode === 'all-departments'
    ? projects.value.filter(project => {
        if (internalYear.value && String(project.academicYear ?? '') !== String(internalYear.value)) return false
        if (selectedSemester.value && Number(project.semester) !== Number(selectedSemester.value)) return false
        return true
      })
    : filteredProjects.value

  if (!exportProjects.length) return

  await loadScoresForProjects(exportProjects)

  const exportRows = exportProjects.flatMap(project => {
    const members = acceptedMembers(project)
    const instructors = getProjectInstructors(project)
    const advisorNames = instructors
      .filter(i => i.role === 'Advisor')
      .map(i => i.name)
      .join(', ')
    const coAdvisorNames = instructors
      .filter(i => i.role === 'Co-Advisor')
      .map(i => i.name)
      .join(', ')
    const committeeNames = instructors
      .filter(i => i.role === 'Committee')
      .map(i => i.name)
      .join(', ')

    const scoreInfo = scoreByProject.value[project._id]
    const score = scoreInfo?.hasScore ? Number(scoreInfo.score) : null
    const shared = {
      'Project Title (EN)': project.projectNameEN || 'Untitled Project',
      'Project Title (TH)': project.projectNameTH || '',
      Department: departmentOf(project) === '—' ? '' : departmentOf(project),
      'Academic Year': project.academicYear || '',
      Semester: project.semester ? `Semester ${project.semester}` : '',
      Advisor: advisorNames,
      'Co-Advisor': coAdvisorNames,
      Committee: committeeNames,
      'Total Score (/100)': score ?? '',
      Status: formatStatus(effectiveStatus(project)),
    }

    if (!members.length) {
      return [{
        ...shared,
        'Student ID': '',
        'Student Name': '',
        'Student Email': '',
        'Member Role': '',
      }]
    }

    return members.map(member => {
      const user = member.user || {}
      return {
        ...shared,
        'Student ID': user.studentId || '',
        'Student Name': `${user.firstName || ''} ${user.lastName || ''}`.trim(),
        'Student Email': user.email || '',
        'Member Role': member.role || (String(project.leader?._id || '') === String(user._id || '') ? 'Leader' : 'Member'),
      }
    })
  })

  const projectHeaders = [
    'Project Title (EN)', 'Project Title (TH)', 'Department',
    'Academic Year', 'Semester', 'Advisor', 'Co-Advisor', 'Committee',
    'Total Score (/100)', 'Status',
    'Student ID', 'Student Name', 'Student Email', 'Member Role',
  ]

  const worksheet = XLSX.utils.json_to_sheet(exportRows, {
    header: projectHeaders,
  })

  worksheet['!cols'] = [
    { wch: 34 }, { wch: 34 }, { wch: 24 }, { wch: 15 },
    { wch: 16 }, { wch: 26 }, { wch: 26 }, { wch: 30 },
    { wch: 19 }, { wch: 16 }, { wch: 18 },
    { wch: 26 }, { wch: 32 }, { wch: 14 },
  ]
  worksheet['!autofilter'] = { ref: XLSX.utils.encode_range({
    s: { r: 0, c: 0 },
    e: { r: Math.max(exportRows.length, 1), c: projectHeaders.length - 1 },
  }) }
  worksheet['!freeze'] = { xSplit: 0, ySplit: 1, topLeftCell: 'A2', activePane: 'bottomLeft', state: 'frozen' }

  const instructorRows = exportProjects.flatMap(project => {
    const instructors = getProjectInstructors(project)
    const dept = departmentOf(project) === '—' ? '' : departmentOf(project)
    const sem = project.semester ? `Semester ${project.semester}` : ''

    if (!instructors.length) {
      return [{
        'Project Title (EN)': project.projectNameEN || 'Untitled Project',
        'Project Title (TH)': project.projectNameTH || '',
        Department: dept,
        'Academic Year': project.academicYear || '',
        Semester: sem,
        'Instructor Role': '',
        'Instructor Name': '—',
        'Instructor Email': '',
        'Evaluated Submissions': '',
        'Score Given': '',
      }]
    }

    return instructors.map(inst => {
      const evalSummary = getInstructorEvaluationSummary(project._id, inst.id)
      return {
        'Project Title (EN)': project.projectNameEN || 'Untitled Project',
        'Project Title (TH)': project.projectNameTH || '',
        Department: dept,
        'Academic Year': project.academicYear || '',
        Semester: sem,
        'Instructor Role': inst.role,
        'Instructor Name': inst.name,
        'Instructor Email': inst.email,
        'Evaluated Submissions': evalSummary.evaluatedCount,
        'Score Given': evalSummary.evaluatedCount > 0 ? evalSummary.totalScore : '',
      }
    })
  })

  const instructorHeaders = [
    'Project Title (EN)', 'Project Title (TH)', 'Department',
    'Academic Year', 'Semester', 'Instructor Role',
    'Instructor Name', 'Instructor Email',
    'Evaluated Submissions', 'Score Given',
  ]

  const instructorSheet = XLSX.utils.json_to_sheet(instructorRows, {
    header: instructorHeaders,
  })
  instructorSheet['!cols'] = [
    { wch: 34 }, { wch: 34 }, { wch: 24 }, { wch: 15 },
    { wch: 16 }, { wch: 18 }, { wch: 28 }, { wch: 32 },
    { wch: 22 }, { wch: 14 },
  ]
  instructorSheet['!autofilter'] = { ref: XLSX.utils.encode_range({
    s: { r: 0, c: 0 },
    e: { r: Math.max(instructorRows.length, 1), c: instructorHeaders.length - 1 },
  }) }
  instructorSheet['!freeze'] = { xSplit: 0, ySplit: 1, topLeftCell: 'A2', activePane: 'bottomLeft', state: 'frozen' }

  const workbook = XLSX.utils.book_new()
  XLSX.utils.book_append_sheet(workbook, worksheet, 'Projects')
  XLSX.utils.book_append_sheet(workbook, instructorSheet, 'Instructors')

  const summaryRows = [
    { Metric: 'Export Mode', Value: exportMode === 'all-departments' ? 'All Departments' : 'Current Filters' },
    { Metric: 'Exported Projects', Value: exportProjects.length },
    { Metric: 'Exported Student Records', Value: exportRows.filter(row => row['Student ID']).length },
    { Metric: 'Exported Instructor Assignments', Value: instructorRows.filter(row => row['Instructor Role']).length },
    { Metric: 'Academic Year Filter', Value: internalYear.value || 'All Years' },
    { Metric: 'Department Filter', Value: exportMode === 'all-departments' ? 'All Departments' : (selectedDepartment.value || 'All Departments') },
    { Metric: 'Semester Filter', Value: selectedSemester.value ? `Semester ${selectedSemester.value}` : 'All Semesters' },
    { Metric: 'Search', Value: exportMode === 'all-departments' ? '(Ignored for all-departments export)' : (search.value || '') },
    { Metric: 'Exported At', Value: new Date().toLocaleString() },
  ]
  const summarySheet = XLSX.utils.json_to_sheet(summaryRows)
  summarySheet['!cols'] = [{ wch: 32 }, { wch: 42 }]
  XLSX.utils.book_append_sheet(workbook, summarySheet, 'Export Summary')

  const safeYear = internalYear.value || 'All_Years'
  const scope = exportMode === 'all-departments' ? 'All_Departments' : 'Filtered'
  const fileName = `Projects_${scope}_${safeYear}_${new Date().toISOString().slice(0, 10)}.xlsx`
  XLSX.writeFile(workbook, fileName, { compression: true })
}

watch(() => props.selectedYear, (newYear) => {
  internalYear.value = newYear ? String(newYear) : null
})

watch(internalYear, (newYear) => {
  emit('update:selectedYear', newYear)
  loadScoresForFiltered()
})

watch([selectedDepartment, selectedSemester], () => {
  loadScoresForFiltered()
})

onMounted(async () => {
  await Promise.allSettled([loadProjects(), loadCatalogMajors()])
})
</script>

<style scoped>
.project-list-wrapper {
  display: block;
  width: 100%;
  max-width: none;
  min-width: 0;
}

.filter-card {
  width: 100%;
  background: rgba(255, 255, 255, 0.96) !important;
  backdrop-filter: blur(16px);
  -webkit-backdrop-filter: blur(16px);
  border: 1px solid #e2e8f0 !important;
  box-shadow: 0 4px 16px rgba(15, 23, 42, 0.04) !important;
  padding: 10px 20px 12px !important;
}

.filter-grid {
  display: flex;
  flex-wrap: wrap;
  align-items: flex-end;
  gap: 12px;
}

.filter-field-label {
  font-size: 0.78rem;
  font-weight: 700;
  color: #334155;
  margin-bottom: 5px;
}

.invisible-label {
  visibility: hidden;
  user-select: none;
}

.filter-search {
  flex: 1 1 250px;
}
.filter-dept { flex: 0 1 220px; min-width: 190px; }
.filter-sm { flex: 0 1 145px; min-width: 130px; }
.filter-actions { flex: 0 0 auto; }

.filter-card :deep(.v-field) {
  background: #ffffff;
  font-size: 0.86rem;
}

.filter-card :deep(.v-field__outline) {
  --v-field-border-opacity: 0.28;
}

.btn-refresh {
  height: 40px;
  padding: 0 16px;
  background: #eff6ff !important;
  border: 1px solid #bfdbfe !important;
  color: #1565c0 !important;
  text-transform: none;
  font-weight: 600;
  font-size: 0.86rem;
  letter-spacing: 0;
}

.btn-export {
  height: 40px;
  padding: 0 18px;
  background: #1565c0 !important;
  color: #ffffff !important;
  text-transform: none;
  font-weight: 600;
  font-size: 0.86rem;
  letter-spacing: 0;
  box-shadow: 0 3px 10px rgba(21, 101, 192, 0.22);
}

.btn-export:disabled {
  background: #cbd5e1 !important;
  color: #64748b !important;
  box-shadow: none;
}

.project-list-card {
  width: 100% !important;
  background: rgba(255, 255, 255, 0.97) !important;
  backdrop-filter: blur(16px);
  -webkit-backdrop-filter: blur(16px);
  border: 1px solid #e2e8f0 !important;
  box-shadow: 0 4px 20px rgba(15, 23, 42, 0.04) !important;
  overflow: hidden;
}

.table-wrap {
  width: 100%;
  overflow-x: auto;
}

.project-table {
  width: 100%;
  background: transparent !important;
}

.project-table :deep(th) {
  background: #f4f7fc !important;
  color: #0f254b !important;
  font-size: 0.82rem !important;
  font-weight: 700 !important;
  border-bottom: 1px solid #e2e8f0 !important;
  white-space: nowrap;
}

.project-table :deep(td) {
  color: #1e293b;
  font-size: 0.86rem;
  padding-top: 12px !important;
  padding-bottom: 12px !important;
  border-bottom: 1px solid #f1f5f9 !important;
}

.project-table :deep(.v-data-table__tr:hover > td) {
  background: #f8fbff !important;
}

.project-title {
  min-width: 230px;
  line-height: 1.35;
}
.title-en {
  color: #0f172a;
  font-weight: 700;
  font-size: 0.9rem;
}
.title-th {
  color: #475569;
  font-size: 0.78rem;
  margin-top: 2px;
}

.dept-badge {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  padding: 4px 12px 4px 5px;
  border-radius: 999px;
  font-size: 0.79rem;
  font-weight: 600;
  white-space: nowrap;
}
.dept-code {
  width: 24px;
  height: 24px;
  border-radius: 50%;
  display: inline-grid;
  place-items: center;
  color: #ffffff;
  font-size: 0.67rem;
  font-weight: 700;
  flex-shrink: 0;
}
.dept-blue { background: #eff6ff; color: #1d4ed8; }
.dept-blue .dept-code { background: #1d4ed8; }
.dept-purple { background: #f3e8ff; color: #6d28d9; }
.dept-purple .dept-code { background: #7c3aed; }
.dept-teal { background: #e0f2fe; color: #0f766e; }
.dept-teal .dept-code { background: #0d9488; }

.year-text {
  font-weight: 600;
  color: #334155;
}

.semester-pill {
  display: inline-block;
  padding: 4px 12px;
  border-radius: 999px;
  background: #eef2ff;
  color: #4338ca;
  font-size: 0.76rem;
  font-weight: 600;
  white-space: nowrap;
}

.total-score-cell {
  display: flex;
  flex-direction: column;
  align-items: center;
  line-height: 1.1;
  min-width: 58px;
}
.score-value {
  color: #1565c0;
  font-size: 1rem;
  font-weight: 800;
}
.score-max {
  color: #94a3b8;
  font-size: 0.7rem;
  margin-top: 2px;
}
.score-empty {
  color: #94a3b8;
  font-weight: 600;
}

.member-badge {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 3px 10px;
  border-radius: 999px;
  background: #f1f5f9;
  color: #334155;
  font-size: 0.8rem;
  font-weight: 600;
}

.status-pill {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 4px 11px;
  border-radius: 999px;
  font-size: 0.78rem;
  font-weight: 600;
  white-space: nowrap;
}
.status-dot {
  width: 7px;
  height: 7px;
  border-radius: 50%;
  background: currentColor;
}
.status-active { background: #dbeafe; color: #1d4ed8; }
.status-completed { background: #dcfce7; color: #15803d; }
.status-pending { background: #fef3c7; color: #b45309; }
.status-rejected { background: #fee2e2; color: #dc2626; }
.status-cancelled { background: #f1f5f9; color: #475569; }

.action-buttons {
  gap: 6px;
  white-space: nowrap;
}
.btn-action {
  text-transform: none !important;
  font-weight: 600 !important;
  font-size: 0.78rem !important;
  letter-spacing: 0 !important;
  background: #ffffff !important;
}
.btn-score {
  border-color: #bfdbfe !important;
  color: #1565c0 !important;
}
.btn-score:hover {
  background: #eff6ff !important;
}
.btn-pdf {
  border-color: #fecaca !important;
  color: #dc2626 !important;
}
.btn-pdf:hover:not(:disabled) {
  background: #fef2f2 !important;
}

@media (max-width: 960px) {
  .filter-search,
  .filter-dept,
  .filter-sm,
  .filter-actions {
    flex: 1 1 100%;
  }
  .filter-actions > div {
    flex: 1;
  }
  .btn-refresh,
  .btn-export {
    width: 100%;
  }
  .action-buttons {
    justify-content: flex-start !important;
    min-width: 210px;
  }
}
</style>