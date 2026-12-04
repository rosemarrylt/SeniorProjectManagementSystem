<template>
  <div class="invitation-page">
    <InstructorAppBar />

    <div class="bg-mesh" aria-hidden="true">
      <span class="blob blob-1"></span>
      <span class="blob blob-2"></span>
      <span class="blob blob-3"></span>
      <span class="blob blob-4"></span>
    </div>

    <main class="page">
      <header class="page-header">
        <div>
          <p class="eyebrow">{{ tx('eyebrow') }}</p>
          <h1>{{ tx('title') }}</h1>
          <p class="subtitle">{{ tx('subtitle') }}</p>
        </div>

        <button
          class="refresh-btn"
          type="button"
          :disabled="loading"
          @click="loadInvitations"
        >
          <span class="refresh-icon" :class="{ spinning: loading }">↻</span>
          {{ loading ? tx('loading') : tx('refresh') }}
        </button>
      </header>

      <div v-if="errorMessage" class="alert error-alert" role="alert">
        <span>!</span>
        <div>
          <strong>{{ tx('loadError') }}</strong>
          <p>{{ errorMessage }}</p>
        </div>
        <button type="button" aria-label="Close" @click="errorMessage = ''">×</button>
      </div>

      <!-- Summary Cards -->
      <section class="summary-grid">
        <article class="summary-card total-card">
          <span class="summary-icon">✉</span>
          <div>
            <strong>{{ invitations.length }}</strong>
            <span>{{ tx('allInvitations') }}</span>
          </div>
        </article>

        <article class="summary-card pending-card">
          <span class="summary-icon">◷</span>
          <div>
            <strong>{{ pendingCount }}</strong>
            <span>{{ tx('pending') }}</span>
          </div>
        </article>

        <article class="summary-card accepted-card">
          <span class="summary-icon">✓</span>
          <div>
            <strong>{{ acceptedCount }}</strong>
            <span>{{ tx('accepted') }}</span>
          </div>
        </article>

        <article class="summary-card declined-card">
          <span class="summary-icon">×</span>
          <div>
            <strong>{{ declinedCount }}</strong>
            <span>{{ tx('declined') }}</span>
          </div>
        </article>
      </section>

      <!-- Invitation List -->
      <section class="content-panel">
        <div class="panel-heading">
          <div class="heading-copy">
            <span class="heading-icon">✉</span>
            <div>
              <h2>{{ tx('listTitle') }}</h2>
              <p>{{ tx('listSubtitle') }}</p>
            </div>
          </div>

          <span class="result-count">
            {{ filteredInvitations.length }} {{ tx('results') }}
          </span>
        </div>

        <!-- Search and Filters -->
        <div class="toolbar">
          <label class="search-box">
            <span>⌕</span>
            <input
              v-model.trim="search"
              type="search"
              :placeholder="tx('searchPlaceholder')"
            />
          </label>

          <select
            v-model="statusFilter"
            class="filter-select"
            :aria-label="tx('filterStatus')"
          >
            <option value="all">{{ tx('allStatuses') }}</option>
            <option value="pending">{{ tx('pending') }}</option>
            <option value="accepted">{{ tx('accepted') }}</option>
            <option value="declined">{{ tx('declined') }}</option>
          </select>

          <select
            v-model="roleFilter"
            class="filter-select"
            :aria-label="tx('filterRole')"
          >
            <option value="all">{{ tx('allRoles') }}</option>
            <option value="advisor">Advisor</option>
            <option value="coAdvisor">Co-Advisor</option>
            <option value="committee">Committee</option>
          </select>
        </div>

        <!-- Loading -->
        <div v-if="loading" class="loading-state">
          <span class="loader"></span>
          <p>{{ tx('loadingInvitations') }}</p>
        </div>

        <!-- Empty State -->
        <div v-else-if="!filteredInvitations.length" class="empty-state">
          <div class="empty-icon">✉</div>

          <h3>
            {{ invitations.length ? tx('noMatch') : tx('emptyTitle') }}
          </h3>

          <p>
            {{ invitations.length ? tx('noMatchSub') : tx('emptySub') }}
          </p>

          <button
            v-if="search || statusFilter !== 'all' || roleFilter !== 'all'"
            type="button"
            class="clear-btn"
            @click="clearFilters"
          >
            {{ tx('clearFilters') }}
          </button>
        </div>

        <!-- Invitation Cards -->
        <div v-else class="invitation-list">
          <article
            v-for="invitation in paginatedInvitations"
            :key="invitation.id"
            class="invitation-card"
          >
            <div class="project-mark">▣</div>

            <div class="invitation-main">
              <div class="card-title-row">
                <h3>{{ invitation.projectName }}</h3>

                <span
                  class="status-pill"
                  :class="`status-${invitation.status}`"
                >
                  {{ statusLabel(invitation.status) }}
                </span>
              </div>

              <p class="project-description">
                {{ invitation.projectDescription || tx('noDescription') }}
              </p>

              <div class="metadata">
                <span>
                  <b>{{ tx('from') }}:</b>
                  {{ invitation.studentName }}
                </span>

                <span>
                  <b>{{ tx('requestedRole') }}:</b>
                  <i class="role-pill" :class="invitation.role">
                    {{ roleLabel(invitation.role) }}
                  </i>
                </span>

                <span>
                  <b>{{ tx('programMajor') }}:</b>
                  {{ formatDegreeProgram(invitation.degreeProgram) || '-' }} / {{ formatMajor(invitation.major) || '-' }}
                </span>

                <span>
                  <b>{{ tx('members') }}:</b>
                  {{ invitation.memberCount }}
                </span>

                <span>
                  <b>{{ tx('sentAt') }}:</b>
                  {{ formatDate(invitation.createdAt) }}
                </span>
              </div>

              <p v-if="invitation.message" class="message">
                <b>{{ tx('message') }}:</b>
                {{ invitation.message }}
              </p>
            </div>

            <div class="card-actions">
              <template v-if="invitation.status === 'pending'">
                <button
                  class="accept-btn"
                  type="button"
                  :disabled="isResponding(invitation.id)"
                  @click="respondInvitation(invitation, 'accepted')"
                >
                  <span
                    v-if="isResponding(invitation.id)"
                    class="button-loader"
                  ></span>
                  <span v-else>✓</span>
                  {{ tx('accept') }}
                </button>

                <button
                  class="decline-btn"
                  type="button"
                  :disabled="isResponding(invitation.id)"
                  @click="respondInvitation(invitation, 'declined')"
                >
                  {{ tx('decline') }}
                </button>
              </template>

              <span v-else class="processed-label">
                {{ tx('alreadyProcessed') }}
              </span>

              <button
                class="detail-btn"
                type="button"
                @click="selectedInvitation = invitation"
              >
                {{ tx('details') }} <span>↗</span>
              </button>
            </div>
          </article>
        </div>

        <!-- Pagination -->
        <footer v-if="filteredInvitations.length" class="pagination">
          <span>
            {{ tx('showing') }}
            {{ pageStart }}–{{ pageEnd }}
            {{ tx('of') }}
            {{ filteredInvitations.length }}
            {{ tx('items') }}
          </span>

          <div class="pagination-controls">
            <label>
              {{ tx('rowsPerPage') }}
              <select v-model.number="pageSize">
                <option :value="5">5</option>
                <option :value="8">8</option>
                <option :value="10">10</option>
                <option :value="20">20</option>
              </select>
            </label>

            <button
              type="button"
              :disabled="currentPage <= 1"
              @click="currentPage--"
              :aria-label="tx('previous')"
            >
              ‹
            </button>

            <button
              v-for="page in visiblePages"
              :key="page"
              type="button"
              :class="{ active: currentPage === page }"
              @click="currentPage = page"
            >
              {{ page }}
            </button>

            <button
              type="button"
              :disabled="currentPage >= pageCount"
              @click="currentPage++"
              :aria-label="tx('next')"
            >
              ›
            </button>
          </div>
        </footer>
      </section>

      <p class="page-footnote">{{ tx('footnote') }}</p>
    </main>

    <!-- Detail Modal -->
    <div
      v-if="selectedInvitation"
      class="modal-backdrop"
      @click.self="selectedInvitation = null"
    >
      <section
        class="detail-modal"
        role="dialog"
        aria-modal="true"
        :aria-label="tx('details')"
      >
        <button
          class="modal-close"
          type="button"
          @click="selectedInvitation = null"
          aria-label="Close"
        >
          ×
        </button>

        <p class="eyebrow">{{ tx('detailEyebrow') }}</p>

        <h2>{{ selectedInvitation.projectName }}</h2>

        <span
          class="status-pill"
          :class="`status-${selectedInvitation.status}`"
        >
          {{ statusLabel(selectedInvitation.status) }}
        </span>

        <div class="detail-grid">
          <div>
            <small>{{ tx('from') }}</small>
            <strong>{{ selectedInvitation.studentName }}</strong>
          </div>

          <div>
            <small>{{ tx('requestedRole') }}</small>
            <strong>{{ roleLabel(selectedInvitation.role) }}</strong>
          </div>

          <div>
            <small>{{ tx('programMajor') }}</small>
            <strong>
              {{ formatDegreeProgram(selectedInvitation.degreeProgram) || '-' }} / {{ formatMajor(selectedInvitation.major) || '-' }}
            </strong>
          </div>

          <div>
            <small>{{ tx('members') }}</small>
            <strong>{{ selectedInvitation.memberCount }}</strong>
          </div>

          <div>
            <small>{{ tx('sentAt') }}</small>
            <strong>{{ formatDate(selectedInvitation.createdAt) }}</strong>
          </div>
        </div>

        <div class="detail-description">
          <h3>{{ tx('projectDescription') }}</h3>
          <p>
            {{ selectedInvitation.projectDescription || tx('noDescription') }}
          </p>
        </div>

        <div v-if="selectedInvitation.message" class="detail-description">
          <h3>{{ tx('message') }}</h3>
          <p>{{ selectedInvitation.message }}</p>
        </div>

        <div
          v-if="selectedInvitation.status === 'pending'"
          class="modal-actions"
        >
          <button
            class="accept-btn"
            type="button"
            :disabled="isResponding(selectedInvitation.id)"
            @click="respondInvitation(selectedInvitation, 'accepted')"
          >
            {{ tx('accept') }}
          </button>

          <button
            class="decline-btn"
            type="button"
            :disabled="isResponding(selectedInvitation.id)"
            @click="respondInvitation(selectedInvitation, 'declined')"
          >
            {{ tx('decline') }}
          </button>
        </div>
      </section>
    </div>
  </div>
</template>

<script setup>
import { computed, onMounted, ref, watch } from 'vue'
import { languageState } from '@/plugins/i18n'
import InstructorAppBar from '@/components/appbar/InstructorAppBar.vue'
import { formatDegreeProgramLabel, formatMajorLabel } from '@/utils/academicCatalog'

const API_BASE_URL = (
  import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000/api'
).replace(/\/$/, '')

// ตั้งค่า endpoint ให้ตรงกับ Backend ของโปรเจกต์
const INVITATIONS_ENDPOINT =
  import.meta.env.VITE_INSTRUCTOR_INVITATIONS_ENDPOINT ||
  '/invitations/received'

const INVITATION_RESPONSE_ENDPOINT =
  import.meta.env.VITE_INSTRUCTOR_INVITATION_RESPONSE_ENDPOINT ||
  '/invitations'

const invitations = ref([])
const degreePrograms = ref([])
const loading = ref(false)
const errorMessage = ref('')
const search = ref('')
const statusFilter = ref('pending')
const roleFilter = ref('all')
const currentPage = ref(1)
const pageSize = ref(8)
const respondingIds = ref([])
const selectedInvitation = ref(null)

// ==========================================
// LANGUAGE
// ==========================================

const messages = {
  th: {
    eyebrow: 'พื้นที่จัดการคำเชิญ',
    title: 'คำเชิญเข้าร่วมโครงการ',
    subtitle: 'ตรวจสอบและตอบรับคำเชิญจากนักศึกษาที่ต้องการให้อาจารย์เป็น Advisor หรือ Committee',
    loading: 'กำลังโหลด...',
    refresh: 'รีเฟรช',
    loadError: 'ไม่สามารถโหลดคำเชิญได้',
    allInvitations: 'คำเชิญทั้งหมด',
    pending: 'รอตอบรับ',
    accepted: 'ตอบรับแล้ว',
    declined: 'ปฏิเสธแล้ว',
    listTitle: 'รายการคำเชิญ',
    listSubtitle: 'คำขอเข้าร่วมโครงการที่ส่งถึงบัญชีของคุณ',
    results: 'รายการ',
    searchPlaceholder: 'ค้นหาชื่อโครงการหรือนักศึกษา...',
    filterStatus: 'กรองตามสถานะ',
    filterRole: 'กรองตามบทบาท',
    allStatuses: 'ทุกสถานะ',
    allRoles: 'ทุกบทบาท',
    loadingInvitations: 'กำลังโหลดรายการคำเชิญ...',
    noMatch: 'ไม่พบรายการที่ตรงกัน',
    noMatchSub: 'ลองเปลี่ยนคำค้นหาหรือตัวกรอง',
    emptyTitle: 'ยังไม่มีคำเชิญใหม่',
    emptySub: 'เมื่อมีนักศึกษาส่งคำเชิญให้คุณ รายการจะแสดงที่หน้านี้',
    clearFilters: 'ล้างตัวกรอง',
    noDescription: 'ไม่มีคำอธิบายโครงการ',
    from: 'ผู้ส่งคำเชิญ',
    requestedRole: 'บทบาทที่ได้รับเชิญ',
    programMajor: 'หลักสูตร / สาขาวิชา',
    members: 'จำนวนสมาชิก',
    sentAt: 'วันที่ส่ง',
    message: 'ข้อความจากนักศึกษา',
    accept: 'ตอบรับคำเชิญ',
    decline: 'ปฏิเสธ',
    alreadyProcessed: 'ดำเนินการแล้ว',
    details: 'ดูรายละเอียด',
    showing: 'แสดง',
    of: 'จาก',
    items: 'รายการ',
    rowsPerPage: 'แสดงต่อหน้า',
    previous: 'ก่อนหน้า',
    next: 'ถัดไป',
    footnote: 'โปรดตรวจสอบชื่อโครงการและบทบาทให้ถูกต้องก่อนตอบรับหรือปฏิเสธคำเชิญ',
    detailEyebrow: 'รายละเอียดคำเชิญ',
    projectDescription: 'รายละเอียดโครงการ',
    acceptConfirm: 'ยืนยันการตอบรับคำเชิญนี้หรือไม่?',
    declineConfirm: 'ยืนยันการปฏิเสธคำเชิญนี้หรือไม่?',
    responseSuccessAccept: 'ตอบรับคำเชิญเรียบร้อยแล้ว',
    responseSuccessDecline: 'ปฏิเสธคำเชิญเรียบร้อยแล้ว',
    responseError: 'ไม่สามารถบันทึกการตอบกลับได้',
    dateUnknown: 'ไม่ระบุวันที่'
  },

  en: {
    eyebrow: 'INVITATION MANAGEMENT',
    title: 'Project Invitations',
    subtitle: 'Review student requests to invite you as an Advisor or Committee member.',
    loading: 'Loading...',
    refresh: 'Refresh',
    loadError: 'Could not load invitations',
    allInvitations: 'All invitations',
    pending: 'Pending',
    accepted: 'Accepted',
    declined: 'Declined',
    listTitle: 'Invitation Requests',
    listSubtitle: 'Project invitations sent to your account',
    results: 'results',
    searchPlaceholder: 'Search project or student...',
    filterStatus: 'Filter by status',
    filterRole: 'Filter by role',
    allStatuses: 'All statuses',
    allRoles: 'All roles',
    loadingInvitations: 'Loading invitations...',
    noMatch: 'No matching invitations',
    noMatchSub: 'Try changing your search or filters.',
    emptyTitle: 'No new invitations',
    emptySub: 'Student invitations will appear here when someone invites you to a project.',
    clearFilters: 'Clear filters',
    noDescription: 'No project description provided',
    from: 'Invited by',
    requestedRole: 'Invited role',
    programMajor: 'Degree Program / Major',
    members: 'Members',
    sentAt: 'Sent at',
    message: 'Student message',
    accept: 'Accept',
    decline: 'Decline',
    alreadyProcessed: 'Already processed',
    details: 'Details',
    showing: 'Showing',
    of: 'of',
    items: 'items',
    rowsPerPage: 'Rows per page',
    previous: 'Previous',
    next: 'Next',
    footnote: 'Please verify the project and invited role before accepting or declining.',
    detailEyebrow: 'INVITATION DETAILS',
    projectDescription: 'Project description',
    acceptConfirm: 'Are you sure you want to accept this invitation?',
    declineConfirm: 'Are you sure you want to decline this invitation?',
    responseSuccessAccept: 'Invitation accepted successfully.',
    responseSuccessDecline: 'Invitation declined successfully.',
    responseError: 'Could not submit your response.',
    dateUnknown: 'Date unavailable'
  }
}

const locale = computed(() =>
  languageState.locale === 'en' ? 'en' : 'th'
)

const tx = key => messages[locale.value][key] || key

function formatDegreeProgram(val) {
  return formatDegreeProgramLabel(val, degreePrograms.value)
}

function formatMajor(val) {
  return formatMajorLabel(val, degreePrograms.value)
}

// ==========================================
// COMPUTED
// ==========================================

const pendingCount = computed(() =>
  invitations.value.filter(item => item.status === 'pending').length
)

const acceptedCount = computed(() =>
  invitations.value.filter(item => item.status === 'accepted').length
)

const declinedCount = computed(() =>
  invitations.value.filter(item => item.status === 'declined').length
)

const filteredInvitations = computed(() => {
  const query = search.value.toLowerCase()

  return invitations.value.filter(item => {
    const searchable = `
      ${item.projectName}
      ${item.studentName}
      ${item.projectDescription}
      ${formatDegreeProgram(item.degreeProgram)}
      ${formatMajor(item.major)}
    `.toLowerCase()

    return (
      (!query || searchable.includes(query)) &&
      (statusFilter.value === 'all' ||
        item.status === statusFilter.value) &&
      (roleFilter.value === 'all' ||
        item.role === roleFilter.value)
    )
  })
})

const pageCount = computed(() =>
  Math.max(
    1,
    Math.ceil(filteredInvitations.value.length / pageSize.value)
  )
)

const paginatedInvitations = computed(() => {
  const start = (currentPage.value - 1) * pageSize.value

  return filteredInvitations.value.slice(
    start,
    start + pageSize.value
  )
})

const pageStart = computed(() =>
  filteredInvitations.value.length
    ? (currentPage.value - 1) * pageSize.value + 1
    : 0
)

const pageEnd = computed(() =>
  Math.min(
    currentPage.value * pageSize.value,
    filteredInvitations.value.length
  )
)

const visiblePages = computed(() => {
  const start = Math.max(
    1,
    Math.min(currentPage.value - 2, pageCount.value - 4)
  )

  const end = Math.min(pageCount.value, start + 4)

  return Array.from(
    { length: end - start + 1 },
    (_, i) => start + i
  )
})

// ==========================================
// WATCHERS
// ==========================================

watch(
  [search, statusFilter, roleFilter, pageSize],
  () => {
    currentPage.value = 1
  }
)

watch(pageCount, count => {
  if (currentPage.value > count) {
    currentPage.value = count
  }
})

// ==========================================
// API
// ==========================================

function getToken() {
  return localStorage.getItem('auth_token')
}

async function apiRequest(path, options = {}) {
  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(getToken()
        ? { Authorization: `Bearer ${getToken()}` }
        : {}),
      ...(options.headers || {})
    }
  })

  const payload = await response.json().catch(() => ({}))

  if (!response.ok) {
    throw new Error(
      payload.message ||
      payload.error ||
      `HTTP ${response.status}`
    )
  }

  return payload
}

// ==========================================
// DATA NORMALIZATION
// ==========================================

function idOf(value) {
  if (value == null) return ''

  if (typeof value === 'object') {
    return String(value._id || value.id || '')
  }

  return String(value)
}

function pickFirstValue(sources, keys) {
  for (const src of sources) {
    if (!src || typeof src !== 'object') continue
    for (const key of keys) {
      const val = src[key]
      if (val !== undefined && val !== null && String(val).trim() !== '') {
        if (typeof val === 'object') {
          const nested =
            val.programCode ||
            val.majorCode ||
            val.code ||
            val.programName ||
            val.majorName ||
            val.name ||
            val.title
          if (nested) return nested
        } else {
          return val
        }
      }
    }
  }
  return ''
}

function normalizeStatus(value) {
  const status = String(value || 'pending').toLowerCase()

  if (['accepted', 'approved', 'accept'].includes(status)) {
    return 'accepted'
  }

  if (['declined', 'rejected', 'reject'].includes(status)) {
    return 'declined'
  }

  return 'pending'
}

function normalizeRole(value) {
  const role = String(value || 'advisor').toLowerCase().replace(/[-_\s]/g, '')
  if (role.includes('committee')) return 'committee'
  if (role.includes('coadvisor')) return 'coAdvisor'
  return 'advisor'
}

function extractSenderName(student, raw) {
  if (raw.studentName || raw.senderName) {
    return raw.studentName || raw.senderName
  }
  if (student && typeof student === 'object') {
    if (student.email && String(student.email).includes('@')) {
      return String(student.email).split('@')[0]
    }
    const full = [student.firstName, student.lastName].filter(Boolean).join(' ').trim()
    return full || student.fullName || student.name || student.studentId || student.username || 'Student'
  }
  if (typeof student === 'string' && student.trim()) {
    return student.includes('@') ? student.split('@')[0] : student
  }
  return 'Student'
}

function normalizeInvitation(raw) {
  const project = raw.project || raw.projectId || {}

  const student =
    raw.student ||
    raw.invitedBy ||
    raw.sender ||
    raw.createdBy ||
    project.leader ||
    {}

  const members = Array.isArray(project.members)
    ? project.members
    : Array.isArray(raw.members)
      ? raw.members
      : []

  const roleValue =
    raw.role ||
    raw.invitedRole ||
    raw.requestedRole ||
    raw.position ||
    'advisor'

  const projectName =
    project.projectNameEN ||
    project.projectNameTH ||
    raw.projectNameEN ||
    raw.projectNameTH ||
    raw.projectName ||
    project.name ||
    'Untitled Project'

  const sourcesForMeta = [raw, project, project.leader, student]
  const degreeProgram = pickFirstValue(sourcesForMeta, ['degreeProgram', 'program', 'degree'])
  const major = pickFirstValue(sourcesForMeta, ['major', 'department', 'majorCode'])

  return {
    id: idOf(raw._id || raw.id || raw.invitationId),
    raw,
    projectId: idOf(project) || idOf(raw.projectId),
    projectName,

    projectDescription:
      project.description ||
      raw.projectDescription ||
      raw.description ||
      '',

    studentName: extractSenderName(student, raw),

    role: normalizeRole(roleValue),

    degreeProgram,
    major,

    status: normalizeStatus(
      raw.status ||
      raw.invitationStatus ||
      raw.responseStatus
    ),

    memberCount: Number(
      raw.memberCount ||
      members.length ||
      0
    ),

    message:
      raw.message ||
      raw.note ||
      raw.invitationMessage ||
      '',

    createdAt:
      raw.createdAt ||
      raw.sentAt ||
      raw.updatedAt ||
      null
  }
}

function extractList(payload) {
  if (Array.isArray(payload)) return payload
  if (Array.isArray(payload.data)) return payload.data
  if (Array.isArray(payload.invitations)) return payload.invitations
  if (Array.isArray(payload.requests)) return payload.requests

  if (Array.isArray(payload.data?.invitations)) {
    return payload.data.invitations
  }

  return []
}

// ==========================================
// LOAD INVITATIONS
// ==========================================

async function loadInvitations() {
  loading.value = true
  errorMessage.value = ''

  try {
    const [payload, programResult] = await Promise.all([
      apiRequest(INVITATIONS_ENDPOINT),
      apiRequest('/academic-programs').catch(() => ({ programs: [] }))
    ])

    degreePrograms.value = Array.isArray(programResult)
      ? programResult
      : Array.isArray(programResult?.programs)
        ? programResult.programs
        : Array.isArray(programResult?.data)
          ? programResult.data
          : []

    invitations.value = extractList(payload)
      .map(normalizeInvitation)
      .filter(item => item.id)

  } catch (error) {
    errorMessage.value =
      `${error.message} — ตรวจสอบ endpoint ${INVITATIONS_ENDPOINT} และ token ของผู้ใช้`

  } finally {
    loading.value = false
  }
}

// ==========================================
// ACCEPT / DECLINE INVITATION
// ==========================================

function isResponding(id) {
  return respondingIds.value.includes(id)
}

async function respondInvitation(invitation, decision) {
  if (!invitation?.id || isResponding(invitation.id)) {
    return
  }

  const confirmMessage =
    decision === 'accepted'
      ? tx('acceptConfirm')
      : tx('declineConfirm')

  if (!window.confirm(confirmMessage)) {
    return
  }

  respondingIds.value = [
    ...respondingIds.value,
    invitation.id
  ]

  errorMessage.value = ''

  try {
    const endpoint =
      `${INVITATION_RESPONSE_ENDPOINT}/${encodeURIComponent(invitation.id)}/respond`

    await apiRequest(endpoint, {
      method: 'PATCH',
      body: JSON.stringify({ status: decision })
    })

    invitation.status = decision

    if (selectedInvitation.value?.id === invitation.id) {
      selectedInvitation.value = {
        ...invitation,
        status: decision
      }
    }

    window.alert(
      decision === 'accepted'
        ? tx('responseSuccessAccept')
        : tx('responseSuccessDecline')
    )

  } catch (error) {
    errorMessage.value =
      `${tx('responseError')} ${error.message}`

  } finally {
    respondingIds.value = respondingIds.value.filter(
      id => id !== invitation.id
    )
  }
}

// ==========================================
// HELPERS
// ==========================================

function roleLabel(role) {
  if (role === 'committee') return 'Committee'
  if (role === 'coAdvisor') return 'Co-Advisor'
  return 'Advisor'
}

function statusLabel(status) {
  return tx(
    status === 'accepted'
      ? 'accepted'
      : status === 'declined'
        ? 'declined'
        : 'pending'
  )
}

function formatDate(value) {
  if (!value) return tx('dateUnknown')

  const date = new Date(value)

  if (Number.isNaN(date.getTime())) {
    return tx('dateUnknown')
  }

  return new Intl.DateTimeFormat(
    locale.value === 'th' ? 'th-TH' : 'en-US',
    {
      dateStyle: 'medium',
      timeStyle: 'short'
    }
  ).format(date)
}

function clearFilters() {
  search.value = ''
  statusFilter.value = 'all'
  roleFilter.value = 'all'
}

// ==========================================
// LIFECYCLE
// ==========================================

onMounted(loadInvitations)
</script>

<style scoped>
* {
  box-sizing: border-box;
}

.invitation-page {
  position: relative;
  isolation: isolate;
  min-height: 100vh;
  overflow: hidden;
  padding: 34px 30px 42px;
  background: #f8f8ff;
  color: #17233d;
  font-family: "Plus Jakarta Sans", Inter, "Segoe UI", sans-serif;
}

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

.page {
  position: relative;
  z-index: 1;
  width: min(1500px, 100%);
  margin: 0 auto;
}

.page-header {
  display: flex;
  justify-content: space-between;
  align-items: flex-end;
  gap: 24px;
  margin-bottom: 26px;
}

.eyebrow {
  margin: 0 0 8px;
  color: #667eea;
  font-size: 11px;
  font-weight: 800;
  letter-spacing: 1.5px;
}

h1 {
  margin: 0;
  color: #17233d;
  font-size: clamp(30px, 3vw, 38px);
  font-weight: 800;
  letter-spacing: -.7px;
}

.subtitle {
  margin: 8px 0 0;
  color: #8290aa;
  font-size: 14px;
  line-height: 1.6;
}

.refresh-btn {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  border: 0;
  border-radius: 10px;
  padding: 12px 17px;
  color: #fff;
  background: #263d70;
  box-shadow: 0 6px 18px #263d7020;
  cursor: pointer;
  font-size: 13px;
  font-weight: 700;
  transition: .2s;
}

.refresh-btn:hover { background: #34518d; transform: translateY(-1px); }
.refresh-btn:disabled { opacity: .6; cursor: wait; }
.refresh-icon { font-size: 17px; }
.spinning { animation: spin 1s linear infinite; }

.summary-grid {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 16px;
  margin-bottom: 22px;
}

.summary-card {
  display: flex;
  align-items: center;
  gap: 15px;
  min-height: 106px;
  padding: 20px;
  border: 1px solid rgba(226, 233, 248, .9);
  border-radius: 18px;
  box-shadow: 0 8px 24px rgba(36, 59, 104, .06);
  transition: transform .2s, box-shadow .2s;
}

.summary-card:hover { transform: translateY(-2px); box-shadow: 0 12px 28px rgba(36, 59, 104, .1); }
.total-card { background: linear-gradient(120deg, #e7f0ff, #f5f8ff); }
.pending-card { background: linear-gradient(120deg, #fff3df, #fffaf1); }
.accepted-card { background: linear-gradient(120deg, #e5f8f2, #f5fffb); }
.declined-card { background: linear-gradient(120deg, #fff0f2, #fff8f9); }

.summary-icon {
  display: grid;
  flex: 0 0 58px;
  width: 58px;
  height: 58px;
  place-items: center;
  border-radius: 50%;
  background: rgba(255, 255, 255, .78);
  font-size: 29px;
  font-weight: 700;
}

.total-card .summary-icon { color: #2468e8; }
.pending-card .summary-icon { color: #df941e; }
.accepted-card .summary-icon { color: #169b72; }
.declined-card .summary-icon { color: #e05d70; }

.summary-card div { display: flex; flex-direction: column; gap: 4px; }
.summary-card strong { color: #17233d; font-size: 29px; line-height: 1; font-weight: 800; }
.summary-card div span { color: #52617c; font-size: 13px; font-weight: 600; }

.content-panel {
  min-width: 0;
  padding: 25px 24px 18px;
  border: 1px solid #e4eaf5;
  border-radius: 20px;
  background: rgba(255, 255, 255, .96);
  box-shadow: 0 8px 25px rgba(36, 59, 104, .06);
}

.panel-heading { display: flex; justify-content: space-between; align-items: center; gap: 16px; }
.heading-copy { display: flex; align-items: center; gap: 13px; }
.heading-icon {
  display: grid;
  place-items: center;
  flex: 0 0 44px;
  width: 44px;
  height: 44px;
  border-radius: 14px;
  color: #3478ee;
  background: #edf4ff;
  font-size: 22px;
}

h2 { margin: 0; color: #1d2d4d; font-size: 22px; font-weight: 800; }
.heading-copy p { margin: 5px 0 0; color: #91a0b9; font-size: 13px; }

.result-count {
  padding: 7px 12px;
  border-radius: 20px;
  color: #4774c7;
  background: #f0f5ff;
  font-size: 12px;
  font-weight: 700;
  white-space: nowrap;
}

.toolbar { display: flex; gap: 10px; margin: 23px 0 17px; }
.search-box {
  display: flex;
  align-items: center;
  gap: 9px;
  flex: 1;
  min-width: 180px;
  max-width: 520px;
  height: 46px;
  padding: 0 14px;
  border: 1px solid #dce5f3;
  border-radius: 11px;
  background: #fff;
  color: #7e91b2;
  transition: border-color .2s, box-shadow .2s;
}

.search-box:focus-within { border-color: #8eaff0; box-shadow: 0 0 0 3px #4f7fe815; }
.search-box span { font-size: 23px; line-height: 1; }
.search-box input {
  width: 100%;
  border: 0;
  outline: 0;
  color: #263958;
  font: inherit;
  font-size: 14px;
  background: transparent;
}
.search-box input::placeholder { color: #9aa6ba; }

.filter-select {
  min-width: 150px;
  height: 46px;
  padding: 0 32px 0 13px;
  border: 1px solid #dce5f3;
  border-radius: 11px;
  color: #536581;
  background: #fff;
  font: inherit;
  font-size: 13px;
  cursor: pointer;
  outline: none;
}

.filter-select:focus { border-color: #8eaff0; box-shadow: 0 0 0 3px #4f7fe815; }

.invitation-list { display: flex; flex-direction: column; gap: 12px; }
.invitation-card {
  display: flex;
  align-items: flex-start;
  gap: 16px;
  padding: 20px;
  border: 1px solid #e4eaf5;
  border-radius: 16px;
  background: #fff;
  transition: border-color .2s, box-shadow .2s, transform .2s;
}

.invitation-card:hover { border-color: #cbdaf5; box-shadow: 0 8px 24px #2c4c8010; transform: translateY(-1px); }
.project-mark {
  display: grid;
  place-items: center;
  flex: 0 0 46px;
  width: 46px;
  height: 46px;
  border-radius: 14px;
  color: #3979ed;
  background: #eef4ff;
  font-size: 21px;
}

.invitation-main { flex: 1; min-width: 0; }
.card-title-row { display: flex; align-items: center; flex-wrap: wrap; gap: 10px; }
.card-title-row h3 { margin: 0; color: #243653; font-size: 16px; font-weight: 800; }
.project-description { margin: 7px 0 10px; color: #75849e; font-size: 13px; line-height: 1.55; }
.metadata { display: flex; flex-wrap: wrap; gap: 8px 18px; color: #71809a; font-size: 12px; }
.metadata b { color: #50617d; font-weight: 700; }

.role-pill {
  display: inline-flex;
  align-items: center;
  padding: 4px 9px;
  border-radius: 20px;
  font-size: 11px;
  font-style: normal;
  font-weight: 800;
}

.role-pill.advisor { color: #2766ce; background: #eaf2ff; }
.role-pill.coAdvisor { color: #0e7490; background: #ecfeff; }
.role-pill.committee { color: #7651ca; background: #f2edff; }

.message {
  margin: 11px 0 0;
  padding: 9px 11px;
  border-left: 3px solid #c7d8fa;
  border-radius: 0 8px 8px 0;
  color: #687994;
  background: #f7f9fe;
  font-size: 12px;
  line-height: 1.5;
}

.message b { color: #435879; }

.status-pill { display: inline-flex; padding: 5px 10px; border-radius: 20px; font-size: 11px; font-weight: 800; white-space: nowrap; }
.status-pending { color: #b8730b; background: #fff4df; }
.status-accepted { color: #13815f; background: #e7f8f1; }
.status-declined { color: #c64d60; background: #fff0f2; }

.card-actions { display: flex; flex-direction: column; align-items: stretch; gap: 8px; flex: 0 0 138px; }
.accept-btn, .decline-btn, .detail-btn, .clear-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 7px;
  min-height: 39px;
  padding: 8px 12px;
  border-radius: 9px;
  font: inherit;
  font-size: 13px;
  font-weight: 750;
  cursor: pointer;
  transition: .2s;
}

.accept-btn { border: 1px solid #3e7be8; color: #fff; background: #477feb; }
.accept-btn:hover { background: #326bd4; }
.decline-btn { border: 1px solid #f0cbd1; color: #c45164; background: #fff; }
.decline-btn:hover { background: #fff3f4; }
.detail-btn { border: 1px solid #dce5f4; color: #526b95; background: #fff; }
.detail-btn:hover { border-color: #a9c1ef; color: #326bd4; }
.accept-btn:disabled, .decline-btn:disabled { opacity: .55; cursor: wait; }
.processed-label { padding: 8px 0; color: #8996aa; font-size: 12px; text-align: center; }

.empty-state, .loading-state {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  min-height: 290px;
  padding: 35px 15px;
  text-align: center;
}

.empty-icon {
  display: grid;
  place-items: center;
  width: 58px;
  height: 58px;
  margin-bottom: 13px;
  border-radius: 17px;
  color: #4b83ef;
  background: #edf4ff;
  font-size: 27px;
}

.empty-state h3 { margin: 0; color: #344563; font-size: 16px; }
.empty-state p, .loading-state p { max-width: 430px; margin: 7px 0 0; color: #8a98b0; font-size: 13px; line-height: 1.6; }
.clear-btn { margin-top: 15px; border: 1px solid #dce5f4; color: #416fca; background: #fff; }

.loader, .button-loader {
  width: 23px;
  height: 23px;
  border: 3px solid #dce7fa;
  border-top-color: #4a7fe7;
  border-radius: 50%;
  animation: spin .8s linear infinite;
}
.button-loader { width: 13px; height: 13px; border-width: 2px; border-color: #ffffff66; border-top-color: #fff; }

.alert { display: flex; align-items: flex-start; gap: 12px; margin-bottom: 18px; padding: 13px 15px; border-radius: 12px; }
.error-alert { border: 1px solid #f4cbd1; color: #a94354; background: #fff5f6; }
.error-alert > span {
  display: grid;
  place-items: center;
  width: 23px;
  height: 23px;
  border-radius: 50%;
  color: #fff;
  background: #d96576;
  font-weight: 800;
}
.error-alert strong { font-size: 13px; }
.error-alert p { margin: 3px 0 0; font-size: 12px; line-height: 1.5; }
.error-alert button { margin-left: auto; border: 0; color: #a94354; background: transparent; font-size: 20px; cursor: pointer; }

.pagination {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 15px;
  margin-top: 19px;
  padding-top: 16px;
  border-top: 1px solid #edf0f6;
  color: #8190aa;
  font-size: 13px;
}

.pagination-controls { display: flex; align-items: center; gap: 6px; }
.pagination-controls label { display: flex; align-items: center; gap: 8px; margin-right: 8px; white-space: nowrap; }
.pagination-controls select { height: 35px; padding: 0 8px; border: 1px solid #dce5f3; border-radius: 9px; color: #526581; background: #fff; }
.pagination-controls button {
  display: grid;
  place-items: center;
  min-width: 35px;
  height: 35px;
  border: 1px solid #e6edf7;
  border-radius: 9px;
  color: #526581;
  background: #fff;
  cursor: pointer;
}
.pagination-controls button:hover:not(:disabled) { border-color: #9bb8ee; color: #326bd4; }
.pagination-controls button.active { border-color: #4b7fe7; color: #fff; background: #4b7fe7; }
.pagination-controls button:disabled { opacity: .4; cursor: not-allowed; }
.page-footnote { margin: 16px 2px 0; color: #91a0b7; font-size: 12px; }

.modal-backdrop {
  position: fixed;
  inset: 0;
  z-index: 20;
  display: grid;
  place-items: center;
  padding: 20px;
  background: #14213b80;
  backdrop-filter: blur(5px);
}

.detail-modal {
  position: relative;
  width: min(620px, 100%);
  max-height: min(85vh, 800px);
  overflow: auto;
  padding: 30px;
  border: 1px solid #e4eaf5;
  border-radius: 20px;
  background: #fff;
  box-shadow: 0 25px 80px #101e3b35;
}

.modal-close {
  position: absolute;
  top: 15px;
  right: 17px;
  width: 34px;
  height: 34px;
  border: 0;
  border-radius: 10px;
  color: #64748b;
  background: #f2f5fa;
  font-size: 23px;
  cursor: pointer;
}

.detail-modal h2 { margin-bottom: 12px; padding-right: 30px; }

.detail-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 16px;
  margin: 23px 0;
  padding: 17px;
  border-radius: 13px;
  background: #f7f9fd;
}

.detail-grid div { display: flex; flex-direction: column; gap: 5px; }
.detail-grid small { color: #8b98ad; font-size: 11px; }
.detail-grid strong { color: #354762; font-size: 14px; }

.detail-description { margin-top: 17px; }
.detail-description h3 { margin: 0 0 6px; color: #344663; font-size: 14px; }
.detail-description p { margin: 0; color: #71809a; font-size: 13px; line-height: 1.7; white-space: pre-wrap; }

.modal-actions { display: flex; gap: 10px; margin-top: 24px; }
.modal-actions button { min-width: 125px; }

@keyframes spin { to { transform: rotate(360deg); } }

@media (max-width: 900px) {
  .invitation-page { padding: 28px 18px 35px; }
  .summary-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  .invitation-card { flex-wrap: wrap; }
  .card-actions { flex-direction: row; flex-basis: 100%; margin-left: 58px; }
  .card-actions > button { flex: 1; }
}

@media (max-width: 600px) {
  .invitation-page { padding: 22px 12px 30px; }
  .page-header { align-items: flex-start; flex-direction: column; }
  .refresh-btn { align-self: flex-end; }
  .summary-grid { gap: 10px; }
  .summary-card { min-height: 88px; gap: 10px; padding: 14px; border-radius: 15px; }
  .summary-icon { flex-basis: 38px; width: 38px; height: 38px; border-radius: 12px; font-size: 19px; }
  .summary-card strong { font-size: 23px; }
  .summary-card div span { font-size: 12px; }
  .content-panel { padding: 18px 13px 14px; border-radius: 17px; }
  .panel-heading { align-items: flex-start; }
  h2 { font-size: 19px; }
  .heading-copy p { font-size: 12px; }
  .toolbar { flex-direction: column; }
  .search-box { max-width: none; flex: auto; }
  .filter-select { width: 100%; }
  .invitation-card { gap: 10px; padding: 14px 12px; }
  .project-mark { flex-basis: 37px; width: 37px; height: 37px; }
  .invitation-main { flex-basis: calc(100% - 50px); }
  .card-title-row h3 { font-size: 14px; }
  .metadata { flex-direction: column; gap: 6px; font-size: 12px; }
  .card-actions { margin-left: 47px; flex-wrap: wrap; }
  .card-actions > button { min-width: 0; }
  .pagination { align-items: flex-start; flex-direction: column; }
  .pagination-controls { flex-wrap: wrap; }
  .pagination-controls label { width: 100%; margin-bottom: 5px; }
  .detail-modal { padding: 24px 18px; }
  .detail-grid { gap: 12px; padding: 13px; }
}

@media (prefers-reduced-motion: reduce) {
  *, *::before, *::after {
    animation-duration: .01ms !important;
    transition-duration: .01ms !important;
    scroll-behavior: auto !important;
  }
}
</style>