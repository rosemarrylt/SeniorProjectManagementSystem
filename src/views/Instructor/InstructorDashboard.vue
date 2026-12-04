<template>
  <div class="lecturer-dashboard">
    <!-- Same animated background as StudentDashboardView -->
    <div class="bg-mesh" aria-hidden="true">
      <div class="blob blob-1"></div>
      <div class="blob blob-2"></div>
      <div class="blob blob-3"></div>
      <div class="blob blob-4"></div>
    </div>

    <main class="page">
      <!-- Welcome -->
      <section class="hero">
        <div>
          <p class="eyebrow">{{ tx("eyebrow") }}</p>
          <h1>{{ tx("title") }}</h1>
          <p class="hero-subtitle">
            {{ tx("welcome") }} <strong>{{ displayName }}</strong> · {{ tx("welcomeSub") }}
          </p>
        </div>

        <div class="hero-actions">
          <div class="term-badges">
            <select v-model="selectedYear" class="term-select" :aria-label="tx('academicYear')">
              <option value="all">{{ tx("allYears") }}</option>
              <option v-for="y in availableYears" :key="y" :value="y">
                {{ locale === 'th' ? `ปีการศึกษา ${y}` : `Academic Year ${y}` }}
              </option>
            </select>
            <select v-model="selectedSemester" class="term-select" :aria-label="tx('semester')">
              <option value="all">{{ tx("allSemesters") }}</option>
              <option v-for="sem in availableSemesters" :key="sem" :value="sem">
                {{ formatSemesterLabel(sem) }}
              </option>
            </select>
          </div>

          <span class="account-role">
            <span class="role-dot"></span>
            {{ tx("role") }}
          </span>
          <button class="refresh-btn" :disabled="loading" @click="loadData">
            <span class="refresh-icon">↻</span>
            {{ loading ? tx('loading') : tx('refresh') }}
          </button>
        </div>
      </section>

      <div v-if="errorMessage" class="alert error">{{ errorMessage }}</div>
      <div v-if="loading" class="loading-state">
        <span class="loader"></span>
        {{ tx("loadingData") }}
      </div>

      <template v-else>
        <!-- Summary cards -->
        <section class="stats-grid">
          <article class="stat-card stat-blue">
            <div class="stat-icon">✉</div>
            <div class="stat-content">
              <strong>{{ invitationCount }}</strong>
              <span>{{ tx("invitations") }}</span>
            </div>
            <span class="stat-arrow">›</span>
          </article>

          <article class="stat-card stat-purple">
            <div class="stat-icon">▱</div>
            <div class="stat-content">
              <strong>{{ termFilteredProjects.length }}</strong>
              <span>{{ tx("accepted") }}</span>
            </div>
            <span class="stat-arrow">›</span>
          </article>

          <article class="stat-card stat-orange">
            <div class="stat-icon">◷</div>
            <div class="stat-content">
              <strong>{{ pendingEvaluationCount }}</strong>
              <span>{{ tx("pending") }}</span>
            </div>
            <span class="stat-arrow">›</span>
          </article>

          <article class="stat-card stat-green">
            <div class="stat-icon">✓</div>
            <div class="stat-content">
              <strong>{{ completedEvaluationCount }}</strong>
              <span>{{ tx("completed") }}</span>
            </div>
            <span class="stat-arrow">›</span>
          </article>
        </section>

        <!-- Invitations and actions -->
        <section class="top-grid">
          <article class="panel invitation-panel">
            <div class="panel-heading">
              <div class="heading-title">
                <span class="heading-icon blue-icon">✉</span>
                <div>
                  <h2>{{ tx("invitationTitle") }}</h2>
                  <p>{{ tx("invitationSub") }}</p>
                </div>
                <span v-if="invitationCount" class="count-badge">{{ invitationCount }}</span>
              </div>

              <select v-model="invitationRoleFilter" class="filter-select compact-select">
                <option value="all">{{ tx("allRoles") }}</option>
                <option value="advisor">Advisor</option>
                <option value="coAdvisor">Co-Advisor</option>
                <option value="committee">Committee</option>
              </select>
            </div>

            <div v-if="!filteredInvitations.length" class="empty-invitations">
              <div class="empty-icon">✉</div>
              <strong>{{ tx("noInvitations") }}</strong>
              <p>{{ tx("noInvitationsSub") }}</p>
            </div>

            <div v-else class="invitation-list">
              <article v-for="invitation in paginatedInvitations" :key="invitation.id" class="invitation-row">
                <div class="project-icon">▣</div>
                <div class="invitation-info">
                  <strong>{{ invitation.projectName }}</strong>
                  <span>{{ invitation.groupLabel }} · {{ invitation.members }} {{ tx("members") }}</span>
                </div>
                <span class="role-pill" :class="invitation.role">{{ invitation.roleLabel }}</span>
                <span class="invitation-time">{{ invitation.timeLabel }}</span>
                <div class="invitation-actions">
                  <button class="detail-btn" type="button" @click="selectedInvitation = invitation">
                    {{ tx("details") }}
                  </button>
                  <button class="accept-btn" type="button" @click="respondInvitation(invitation, 'accepted')">
                    {{ tx("accept") }}
                  </button>
                  <button class="decline-btn" type="button" @click="respondInvitation(invitation, 'declined')">
                    {{ tx("decline") }}
                  </button>
                </div>
              </article>
            </div>

            <!-- Pagination สไตล์ Admin -->
            <div class="admin-pagination">
              <span class="admin-page-label">{{ tx('itemsPerPage') }}</span>
              <select v-model.number="invitationPageSize" class="admin-page-select" :aria-label="tx('itemsPerPage')">
                <option :value="5">5</option>
                <option :value="10">10</option>
                <option :value="20">20</option>
              </select>

              <span class="admin-page-range">
                {{ invPageStart }}–{{ invPageEnd }} {{ tx('of') }} {{ filteredInvitations.length }}
              </span>

              <div class="admin-nav-btns">
                <button
                  type="button"
                  class="admin-nav-btn"
                  :disabled="invitationPage <= 1"
                  @click="invitationPage = 1"
                  :aria-label="tx('firstPage')"
                >
                  <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                    <line x1="6" y1="6" x2="6" y2="18" />
                    <polyline points="17 18 11 12 17 6" />
                  </svg>
                </button>
                <button
                  type="button"
                  class="admin-nav-btn"
                  :disabled="invitationPage <= 1"
                  @click="invitationPage--"
                  :aria-label="tx('previous')"
                >
                  <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                    <polyline points="15 18 9 12 15 6" />
                  </svg>
                </button>
                <button
                  type="button"
                  class="admin-nav-btn"
                  :disabled="invitationPage >= invitationPageCount"
                  @click="invitationPage++"
                  :aria-label="tx('next')"
                >
                  <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                    <polyline points="9 18 15 12 9 6" />
                  </svg>
                </button>
                <button
                  type="button"
                  class="admin-nav-btn"
                  :disabled="invitationPage >= invitationPageCount"
                  @click="invitationPage = invitationPageCount"
                  :aria-label="tx('lastPage')"
                >
                  <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                    <polyline points="7 18 13 12 7 6" />
                    <line x1="18" y1="6" x2="18" y2="18" />
                  </svg>
                </button>
              </div>
            </div>
          </article>

          <!-- Action Required -->
          <article class="panel action-panel">
            <div class="panel-heading">
              <div class="heading-title">
                <span class="heading-icon orange-icon">▤</span>
                <div>
                  <h2>{{ tx("actionTitle") }}</h2>
                  <p>{{ tx("actionSub") }}</p>
                </div>
              </div>
            </div>

            <div class="action-list">
              <button class="action-row" @click="setQuickFilter('pending')">
                <span class="action-symbol orange-symbol">◷</span>
                <span>{{ tx("review") }}</span>
                <b>{{ pendingEvaluationCount }}</b>
              </button>
              <button class="action-row" @click="setQuickFilter('revision')">
                <span class="action-symbol purple-symbol">▤</span>
                <span>{{ tx("revisions") }}</span>
                <b>{{ revisionCount }}</b>
              </button>
              <button class="action-row" @click="setQuickFilter('committee')">
                <span class="action-symbol blue-symbol">▥</span>
                <span>{{ tx("committeeWork") }}</span>
                <b>{{ committeeProjectCount }}</b>
              </button>
            </div>
          </article>
        </section>

        <!-- Assigned Projects -->
        <section id="assigned-projects" class="panel projects-panel">
          <div class="heading-title">
            <span class="heading-icon blue-icon">▱</span>
            <div>
              <h2>{{ tx("projectsTitle") }}</h2>
              <p>{{ tx("projectsSub") }}</p>
            </div>
          </div>

          <!-- แถบค้นหาและตัวกรองมี Label ด้านบนเหมือนหน้า Admin -->
          <div class="admin-filter-toolbar">
            <div class="admin-search-box">
              <svg class="search-svg" viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                <circle cx="11" cy="11" r="8" />
                <line x1="21" y1="21" x2="16.65" y2="16.65" />
              </svg>
              <input
                v-model="search"
                type="search"
                :placeholder="tx('search')"
              />
            </div>

            <div class="admin-filter-group">
              <label>{{ tx('academicYear') }}</label>
              <select v-model="selectedYear" class="admin-toolbar-select">
                <option value="all">{{ tx('allYearsShort') }}</option>
                <option v-for="y in availableYears" :key="y" :value="y">{{ y }}</option>
              </select>
            </div>

            <div class="admin-filter-group">
              <label>{{ tx('department') }}</label>
              <select v-model="majorFilter" class="admin-toolbar-select">
                <option value="all">{{ tx('allDepartments') }}</option>
                <option v-for="maj in availableMajors" :key="maj" :value="maj">
                  {{ formatMajor(maj) }}
                </option>
              </select>
            </div>

            <div class="admin-filter-group">
              <label>{{ tx('semester') }}</label>
              <select v-model="selectedSemester" class="admin-toolbar-select">
                <option value="all">{{ tx('all') }}</option>
                <option v-for="sem in availableSemesters" :key="sem" :value="sem">
                  {{ formatSemesterLabel(sem) }}
                </option>
              </select>
            </div>

            <div class="admin-filter-group">
              <label>{{ tx('myRole') }}</label>
              <select v-model="roleFilter" class="admin-toolbar-select">
                <option value="all">{{ tx('all') }}</option>
                <option value="advisor">Advisor</option>
                <option value="coAdvisor">Co-Advisor</option>
                <option value="committee">Committee</option>
              </select>
            </div>

            <div class="admin-filter-group">
              <label>{{ tx('status') }}</label>
              <select v-model="statusFilter" class="admin-toolbar-select">
                <option value="all">{{ tx('all') }}</option>
                <option value="pending">{{ locale === 'th' ? 'รอประเมิน' : 'Pending' }}</option>
                <option value="revision">{{ tx('revision') }}</option>
                <option value="completed">{{ locale === 'th' ? 'เสร็จสิ้น' : 'Completed' }}</option>
              </select>
            </div>

            <div class="admin-toolbar-actions">
              <button type="button" class="admin-refresh-btn" :disabled="loading" @click="loadData">
                <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
                  <polyline points="23 4 23 10 17 10" />
                  <polyline points="1 20 1 14 7 14" />
                  <path d="M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15" />
                </svg>
                {{ tx('refreshShort') }}
              </button>
            </div>
          </div>

          <div v-if="!filteredProjects.length" class="empty-projects">
            <div class="empty-icon">▱</div>
            <strong>{{ tx("noProjects") }}</strong>
            <p>
              {{ termFilteredProjects.length
                ? tx("noMatch")
                : tx("noAssigned") }}
            </p>
          </div>

          <div v-else class="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>{{ tx("projectTitle") }}</th>
                  <th>{{ tx("department") }}</th>
                  <th class="text-center">{{ tx("year") }}</th>
                  <th class="text-center">{{ tx("semester") }}</th>
                  <th class="text-center">{{ tx("myRole") }}</th>
                  <th class="text-center">{{ tx("memberHeader") }}</th>
                  <th class="text-center">{{ tx("currentPhase") }}</th>
                  <th class="text-center">{{ tx("status") }}</th>
                  <th class="text-center">{{ tx("actions") }}</th>
                </tr>
              </thead>
              <tbody>
                <tr v-for="project in paginatedProjects" :key="project._id">
                  <td class="project-cell">
                    <div class="project-name">{{ project.projectNameEN || project.projectNameTH || 'Untitled Project' }}</div>
                    <small>{{ project.projectNameTH || 'ไม่มีชื่อภาษาไทย' }}</small>
                  </td>
                  <td>
                    <span class="dept-pill">
                      <span class="dept-code">{{ majorShortCode(project.major) }}</span>
                      <span>{{ formatMajor(project.major) || '-' }}</span>
                    </span>
                  </td>
                  <td class="text-center year-cell">{{ project.academicYear || '-' }}</td>
                  <td class="text-center">
                    <span class="semester-pill">{{ formatSemesterLabel(project.semester) }}</span>
                  </td>
                  <td class="text-center">
                    <div class="role-stack center-stack">
                      <span
                        v-for="r in myRoles(project)"
                        :key="r"
                        class="role-pill"
                        :class="r"
                      >
                        {{ formatRoleBadge(r) }}
                      </span>
                    </div>
                  </td>
                  <td class="text-center">
                    <span class="member-pill">
                      <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                        <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
                        <circle cx="9" cy="7" r="4" />
                        <path d="M23 21v-2a4 4 0 0 0-3-3.87" />
                        <path d="M16 3.13a4 4 0 0 1 0 7.75" />
                      </svg>
                      {{ memberCount(project) }}
                    </span>
                  </td>
                  <!-- ช่องแยกสำหรับบอกขั้นตอน (Current Phase) -->
                  <td class="text-center">
                    <span class="phase-pill">
                      {{ phaseLabelShort(project.currentPhase) }}
                    </span>
                  </td>
                  <td class="text-center">
                    <span class="status-pill" :class="statusClass(project)">
                      <span class="status-dot"></span>
                      {{ statusLabel(project) }}
                    </span>
                  </td>
                  <!-- ช่อง Actions จัดกึ่งกลาง พร้อมปุ่มเปลี่ยนสีเมื่อให้คะแนนครบ -->
                  <td class="text-center">
                    <button
                      type="button"
                      class="eval-action-btn"
                      :class="isProjectFullyEvaluated(project) ? 'is-completed' : 'is-pending'"
                      @click="openEvaluation(project)"
                    >
                      <template v-if="isProjectFullyEvaluated(project)">
                        <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
                          <polyline points="20 6 9 17 4 12" />
                        </svg>
                        <span>{{ tx("evaluated") }}</span>
                      </template>
                      <template v-else>
                        <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
                          <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7" />
                          <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z" />
                        </svg>
                        <span>{{ tx("evaluate") }}</span>
                        <span class="btn-arrow">↗</span>
                      </template>
                    </button>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>

          <!-- Pagination สไตล์ Admin -->
          <div class="admin-pagination">
            <span class="admin-page-label">{{ tx('itemsPerPage') }}</span>
            <select v-model.number="pageSize" class="admin-page-select" :aria-label="tx('itemsPerPage')">
              <option :value="5">5</option>
              <option :value="10">10</option>
              <option :value="20">20</option>
            </select>

            <span class="admin-page-range">
              {{ pageStart }}–{{ pageEnd }} {{ tx('of') }} {{ filteredProjects.length }}
            </span>

            <div class="admin-nav-btns">
              <button
                type="button"
                class="admin-nav-btn"
                :disabled="currentPage <= 1"
                @click="currentPage = 1"
                :aria-label="tx('firstPage')"
              >
                <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                  <line x1="6" y1="6" x2="6" y2="18" />
                  <polyline points="17 18 11 12 17 6" />
                </svg>
              </button>
              <button
                type="button"
                class="admin-nav-btn"
                :disabled="currentPage <= 1"
                @click="currentPage--"
                :aria-label="tx('previous')"
              >
                <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                  <polyline points="15 18 9 12 15 6" />
                </svg>
              </button>
              <button
                type="button"
                class="admin-nav-btn"
                :disabled="currentPage >= pageCount"
                @click="currentPage++"
                :aria-label="tx('next')"
              >
                <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                  <polyline points="9 18 15 12 9 6" />
                </svg>
              </button>
              <button
                type="button"
                class="admin-nav-btn"
                :disabled="currentPage >= pageCount"
                @click="currentPage = pageCount"
                :aria-label="tx('lastPage')"
              >
                <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                  <polyline points="7 18 13 12 7 6" />
                  <line x1="18" y1="6" x2="18" y2="18" />
                </svg>
              </button>
            </div>
          </div>
        </section>

        <p class="footnote">
          {{ tx("footnote") }}
        </p>
      </template>
    </main>

    <!-- Modal ดูรายละเอียดโปรเจคจาก Project Invitations -->
    <div
      v-if="selectedInvitation"
      class="modal-backdrop"
      @click.self="selectedInvitation = null"
    >
      <section class="detail-modal" role="dialog" aria-modal="true">
        <button class="modal-close" type="button" @click="selectedInvitation = null" aria-label="Close">×</button>

        <p class="eyebrow">{{ tx('detailEyebrow') }}</p>
        <h2>{{ selectedInvitation.projectName }}</h2>
        <p v-if="selectedInvitation.projectNameTH" class="modal-subtitle">{{ selectedInvitation.projectNameTH }}</p>

        <div class="detail-grid">
          <div>
            <small>{{ tx('invitedBy') }}</small>
            <strong>{{ selectedInvitation.studentName }}</strong>
          </div>
          <div>
            <small>{{ tx('requestedRole') }}</small>
            <span class="role-pill" :class="selectedInvitation.role">{{ selectedInvitation.roleLabel }}</span>
          </div>
          <div>
            <small>{{ tx('programMajor') }}</small>
            <strong>{{ selectedInvitation.degreeProgramLabel || '-' }} / {{ selectedInvitation.majorLabel || '-' }}</strong>
          </div>
          <div>
            <small>{{ tx('academicYear') }}</small>
            <strong>
              {{ selectedInvitation.academicYear || '-' }}
              <template v-if="selectedInvitation.semester"> ({{ tx('termShort') }} {{ selectedInvitation.semester }})</template>
            </strong>
          </div>
          <div>
            <small>{{ tx('members') }}</small>
            <strong>{{ selectedInvitation.members }} {{ tx('members') }}</strong>
          </div>
          <div>
            <small>{{ tx('sentAt') }}</small>
            <strong>{{ selectedInvitation.timeLabel || '-' }}</strong>
          </div>
        </div>

        <div class="detail-section">
          <h3>{{ tx('projectDescription') }}</h3>
          <p>{{ selectedInvitation.description || tx('noDescription') }}</p>
        </div>

        <div v-if="selectedInvitation.memberStudentIds.length" class="detail-section">
          <h3>{{ tx('memberList') }}</h3>
          <ul class="member-detail-list">
            <li v-for="(studentId, idx) in selectedInvitation.memberStudentIds" :key="idx">
              {{ studentId }}
            </li>
          </ul>
        </div>

        <div v-if="selectedInvitation.message" class="detail-section">
          <h3>{{ tx('studentMessage') }}</h3>
          <p class="student-msg-box">{{ selectedInvitation.message }}</p>
        </div>

        <div class="modal-actions">
          <button class="decline-btn" type="button" @click="respondInvitation(selectedInvitation, 'declined')">
            {{ tx('decline') }}
          </button>
          <button class="accept-btn" type="button" @click="respondInvitation(selectedInvitation, 'accepted')">
            {{ tx('accept') }}
          </button>
        </div>
      </section>
    </div>
  </div>
</template>

<script setup>
import { computed, onMounted, ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import { languageState } from '@/plugins/i18n'
import { formatDegreeProgramLabel, formatMajorLabel } from '@/utils/academicCatalog'

const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000/api').replace(/\/$/, '')
const router = useRouter()

const currentUser = ref(null)
const projects = ref([])
const degreePrograms = ref([])
const invitations = ref([])
const evaluationStats = ref({ pending: 0, completed: 0 })
const projectEvalStatusMap = ref({}) // เก็บสถานะการประเมินรายโปรเจคของอาจารย์คนนี้
const loading = ref(false)
const errorMessage = ref('')

// Filters & Pagination (Projects)
const search = ref('')
const majorFilter = ref('all')
const roleFilter = ref('all')
const statusFilter = ref('all')
const selectedYear = ref('all')
const selectedSemester = ref('all')
const currentPage = ref(1)
const pageSize = ref(10)

// Invitations Pagination & Modal
const invitationRoleFilter = ref('all')
const invitationPage = ref(1)
const invitationPageSize = ref(5)
const selectedInvitation = ref(null)

const messages = {
  th: {
    eyebrow: 'พื้นที่ทำงานการประเมิน',
    title: 'แดชบอร์ดอาจารย์',
    welcome: 'ยินดีต้อนรับ',
    welcomeSub: 'จัดการคำเชิญ โครงการ และงานประเมินของคุณ',
    role: 'อาจารย์ (Advisor / Co-Advisor / Committee)',
    loading: 'กำลังโหลด...',
    refresh: 'รีเฟรชข้อมูล',
    refreshShort: 'รีเฟรช',
    loadingData: 'กำลังโหลดข้อมูล...',
    invitations: 'คำเชิญใหม่',
    accepted: 'โครงการที่ตอบรับแล้ว',
    pending: 'รอประเมิน',
    completed: 'ประเมินเสร็จแล้ว',
    invitationTitle: 'คำเชิญเข้าร่วมโครงการ',
    invitationSub: 'คำขอที่นักศึกษาส่งถึงคุณ',
    noInvitations: 'ยังไม่มีคำเชิญใหม่',
    noInvitationsSub: 'คำเชิญจากนักศึกษาให้เป็น Advisor, Co-Advisor หรือ Committee จะแสดงที่นี่',
    members: 'สมาชิก',
    details: 'รายละเอียด',
    accept: 'รับคำเชิญ',
    decline: 'ปฏิเสธ',
    actionTitle: 'งานที่ต้องดำเนินการ',
    actionSub: 'รายการที่ต้องติดตาม',
    review: 'รอตรวจเอกสาร / ประเมิน',
    revisions: 'โครงการที่ขอแก้ไข',
    committeeWork: 'งานในฐานะ Committee',
    projectsTitle: 'โครงการที่ได้รับมอบหมาย',
    projectsSub: 'โครงการที่คุณเป็น Advisor, Co-Advisor หรือ Committee',
    search: 'ค้นหาชื่อโครงการ, ชื่อนักศึกษา หรือรหัสนักศึกษา...',
    allDepartments: 'ทุกสาขาวิชา',
    allRoles: 'บทบาท: ทั้งหมด',
    all: 'ทั้งหมด',
    allYears: 'ปีการศึกษา: ทั้งหมด',
    allYearsShort: 'ทุกปี',
    allSemesters: 'ทุกภาคการศึกษา',
    department: 'สาขาวิชา',
    semester: 'ภาคการศึกษา',
    termShort: 'เทอม',
    programMajor: 'หลักสูตร / สาขาวิชา',
    revision: 'ขอแก้ไข',
    noProjects: 'ยังไม่พบโครงการ',
    noMatch: 'ไม่พบโครงการที่ตรงกับคำค้นหาหรือตัวกรอง',
    noAssigned: 'เมื่อคุณตอบรับคำเชิญหรือได้รับมอบหมายโครงการ รายการจะแสดงที่นี่',
    projectTitle: 'ชื่อโครงการ',
    academicYear: 'ปีการศึกษา',
    year: 'ปี',
    memberHeader: 'สมาชิก',
    myRole: 'บทบาทของฉัน',
    currentPhase: 'ขั้นตอนปัจจุบัน',
    status: 'สถานะ',
    actions: 'การดำเนินการ',
    evaluate: 'ให้คะแนน',
    evaluated: 'ให้คะแนนครบแล้ว',
    itemsPerPage: 'รายการต่อหน้า:',
    of: 'จาก',
    firstPage: 'หน้าแรก',
    previous: 'ก่อนหน้า',
    next: 'ถัดไป',
    lastPage: 'หน้าสุดท้าย',
    footnote: 'แสดงโครงการสำหรับอาจารย์ที่เข้าสู่ระบบ · บทบาท Advisor / Co-Advisor / Committee กำหนดตามแต่ละโครงการ',
    detailEyebrow: 'รายละเอียดคำเชิญเข้าร่วมโครงการ',
    invitedBy: 'ผู้ส่งคำเชิญ',
    requestedRole: 'บทบาทที่เชิญ',
    sentAt: 'วันที่ส่งคำเชิญ',
    projectDescription: 'รายละเอียดโครงงาน',
    noDescription: 'ไม่มีคำอธิบายโครงงาน',
    memberList: 'รหัสนักศึกษาสมาชิกในกลุ่ม',
    studentMessage: 'ข้อความเพิ่มเติมจากนักศึกษา'
  },
  en: {
    eyebrow: 'EVALUATION WORKSPACE',
    title: 'Lecturer Dashboard',
    welcome: 'Welcome',
    welcomeSub: 'Manage your invitations, projects, and evaluations',
    role: 'Lecturer (Advisor / Co-Advisor / Committee)',
    loading: 'Loading...',
    refresh: 'Refresh',
    refreshShort: 'Refresh',
    loadingData: 'Loading data...',
    invitations: 'New Invitations',
    accepted: 'Accepted Projects',
    pending: 'Pending Evaluation',
    completed: 'Completed Evaluations',
    invitationTitle: 'Project Invitations',
    invitationSub: 'Requests sent to you by students',
    noInvitations: 'No new invitations',
    noInvitationsSub: 'Student invitations to become an Advisor, Co-Advisor, or Committee member will appear here.',
    members: 'members',
    details: 'Details',
    accept: 'Accept',
    decline: 'Decline',
    actionTitle: 'Action Required',
    actionSub: 'Items that need your attention',
    review: 'Documents / evaluations to review',
    revisions: 'Projects requiring revision',
    committeeWork: 'Committee assignments',
    projectsTitle: 'Assigned Projects',
    projectsSub: 'Projects where you are an Advisor, Co-Advisor, or Committee member',
    search: 'Search project, student name or student ID',
    allDepartments: 'All Departments',
    allRoles: 'Role: All',
    all: 'All',
    allYears: 'Academic Year: All',
    allYearsShort: 'All Years',
    allSemesters: 'All Semesters',
    department: 'Department',
    semester: 'Semester',
    termShort: 'Term',
    programMajor: 'Degree Program / Major',
    revision: 'Revision Requested',
    noProjects: 'No projects found',
    noMatch: 'No projects match your search or filters',
    noAssigned: 'Projects will appear here after you accept an invitation or are assigned to them.',
    projectTitle: 'Project Title',
    academicYear: 'Academic Year',
    year: 'Year',
    memberHeader: 'Members',
    myRole: 'My Role',
    currentPhase: 'Current Phase',
    status: 'Status',
    actions: 'Actions',
    evaluate: 'Evaluate',
    evaluated: 'Evaluated',
    itemsPerPage: 'Items per page:',
    of: 'of',
    firstPage: 'First page',
    previous: 'Previous',
    next: 'Next',
    lastPage: 'Last page',
    footnote: 'Projects are shown for the signed-in lecturer · Advisor / Co-Advisor / Committee roles are determined per project',
    detailEyebrow: 'PROJECT INVITATION DETAILS',
    invitedBy: 'Invited By',
    requestedRole: 'Invited Role',
    sentAt: 'Sent At',
    projectDescription: 'Project Description',
    noDescription: 'No project description provided.',
    memberList: 'Team Members (Student ID)',
    studentMessage: 'Message from Student'
  }
}

const locale = computed(() => languageState.locale === 'en' ? 'en' : 'th')
function tx(key) {
  return messages[locale.value][key] || key
}

const token = () => localStorage.getItem('auth_token')

async function apiRequest(path, options = {}) {
  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(token() ? { Authorization: `Bearer ${token()}` } : {}),
      ...(options.headers || {})
    }
  })

  const data = await response.json().catch(() => ({}))
  if (!response.ok) {
    throw new Error(data.message || `Request failed (${response.status})`)
  }
  return data
}

function idOf(value) {
  if (!value) return ''
  return String(typeof value === 'object' ? (value._id || value.id || '') : value)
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

const myId = computed(() =>
  idOf(currentUser.value?.id || currentUser.value?._id || currentUser.value?.userId)
)

const displayName = computed(() => {
  const user = currentUser.value || {}
  const email = user.email || ''
  if (email && email.includes('@')) {
    const prefix = email.split('@')[0]
    return prefix.charAt(0).toUpperCase() + prefix.slice(1)
  }
  const fullName = [user.firstName, user.lastName].filter(Boolean).join(' ').trim()
  return fullName || user.name || user.fullName || user.username || 'อาจารย์'
})

function formatDegreeProgram(val) {
  return formatDegreeProgramLabel(val, degreePrograms.value)
}

function formatMajor(val) {
  return formatMajorLabel(val, degreePrograms.value)
}

function majorShortCode(val) {
  if (!val) return 'DP'
  return formatMajor(val)
    .split(' ')
    .filter(Boolean)
    .map(word => word[0])
    .join('')
    .slice(0, 3)
    .toUpperCase()
}

function extractStudentIdFromEmail(person) {
  if (!person) return ''
  if (typeof person === 'string') {
    return person.includes('@') ? person.split('@')[0] : person
  }
  const userObj = person.user || person
  const email = userObj?.email || ''
  if (email && email.includes('@')) {
    return email.split('@')[0]
  }
  return userObj?.studentId || [userObj?.firstName, userObj?.lastName].filter(Boolean).join(' ') || ''
}

function formatSemesterLabel(sem) {
  if (!sem) return '-'
  const s = String(sem)
  if (s === '3') return locale.value === 'th' ? 'ภาคฤดูร้อน' : 'Summer'
  return locale.value === 'th' ? `เทอม ${s}` : `Semester ${s}`
}

function myRoles(project) {
  const id = myId.value
  if (!id) return []

  const roles = []
  if (idOf(project.advisor) === id) roles.push('advisor')
  if (idOf(project.coAdvisor) === id) roles.push('coAdvisor')
  if (Array.isArray(project.committee) &&
      project.committee.some(person => idOf(person) === id)) {
    roles.push('committee')
  }

  return roles
}

function formatRoleBadge(role) {
  if (role === 'advisor') return 'Advisor'
  if (role === 'coAdvisor') return 'Co-Advisor'
  return 'Committee'
}

function isAssigned(project) {
  return myRoles(project).length > 0
}

const assignedProjects = computed(() => projects.value.filter(isAssigned))

const availableYears = computed(() => {
  const years = new Set([
    ...assignedProjects.value.map(p => String(p.academicYear || '').trim()),
    ...invitations.value.map(i => String(i.academicYear || '').trim())
  ].filter(Boolean))
  return Array.from(years).sort((a, b) => b.localeCompare(a))
})

const availableSemesters = computed(() => {
  const sems = new Set([
    ...assignedProjects.value.map(p => String(p.semester || '').trim()),
    ...invitations.value.map(i => String(i.semester || '').trim())
  ].filter(Boolean))
  if (!sems.size) return ['1', '2']
  return Array.from(sems).sort()
})

const termFilteredProjects = computed(() => {
  return assignedProjects.value.filter(project => {
    const matchYear = selectedYear.value === 'all' || String(project.academicYear || '') === selectedYear.value
    const matchSem = selectedSemester.value === 'all' || String(project.semester || '') === selectedSemester.value
    return matchYear && matchSem
  })
})

const availableMajors = computed(() => {
  const set = new Set([
    ...termFilteredProjects.value.map(p => p.major),
    ...invitations.value.map(i => i.major)
  ].filter(Boolean))
  return Array.from(set).sort()
})

const filteredProjects = computed(() => {
  const q = search.value.trim().toLowerCase()

  return termFilteredProjects.value.filter(project => {
    const memberEmails = Array.isArray(project.members)
      ? project.members.map(m => extractStudentIdFromEmail(m)).join(' ')
      : ''
    const leaderId = extractStudentIdFromEmail(project.leader)
    const searchableText = `${project.projectNameEN || ''} ${project.projectNameTH || ''} ${leaderId} ${memberEmails}`.toLowerCase()
    const roles = myRoles(project)

    const matchesSearch = !q || searchableText.includes(q)
    const matchesMajor = majorFilter.value === 'all' || project.major === majorFilter.value
    const matchesRole = roleFilter.value === 'all' || roles.includes(roleFilter.value)

    const status = normalizedStatus(project)
    const matchesStatus =
      statusFilter.value === 'all' ||
      (statusFilter.value === 'pending' && status === 'pending') ||
      (statusFilter.value === 'revision' && status === 'revision') ||
      (statusFilter.value === 'completed' && status === 'completed')

    return matchesSearch && matchesMajor && matchesRole && matchesStatus
  })
})

const pageCount = computed(() => Math.max(1, Math.ceil(filteredProjects.value.length / pageSize.value)))
const paginatedProjects = computed(() => {
  const start = (currentPage.value - 1) * pageSize.value
  return filteredProjects.value.slice(start, start + pageSize.value)
})
const pageStart = computed(() => filteredProjects.value.length ? (currentPage.value - 1) * pageSize.value + 1 : 0)
const pageEnd = computed(() => Math.min(currentPage.value * pageSize.value, filteredProjects.value.length))

watch([search, majorFilter, roleFilter, statusFilter, selectedYear, selectedSemester, pageSize], () => {
  currentPage.value = 1
})
watch(pageCount, total => {
  if (currentPage.value > total) currentPage.value = total
})

// Invitations Filtering & Pagination
const invitationCount = computed(() => invitations.value.length)
const filteredInvitations = computed(() => {
  if (invitationRoleFilter.value === 'all') return invitations.value
  return invitations.value.filter(item => item.role === invitationRoleFilter.value)
})
const invitationPageCount = computed(() =>
  Math.max(1, Math.ceil(filteredInvitations.value.length / invitationPageSize.value))
)
const paginatedInvitations = computed(() => {
  const start = (invitationPage.value - 1) * invitationPageSize.value
  return filteredInvitations.value.slice(start, start + invitationPageSize.value)
})
const invPageStart = computed(() =>
  filteredInvitations.value.length ? (invitationPage.value - 1) * invitationPageSize.value + 1 : 0
)
const invPageEnd = computed(() =>
  Math.min(invitationPage.value * invitationPageSize.value, filteredInvitations.value.length)
)

watch([invitationRoleFilter, invitationPageSize], () => {
  invitationPage.value = 1
})
watch(invitationPageCount, total => {
  if (invitationPage.value > total) invitationPage.value = total
})

const committeeProjectCount = computed(() =>
  termFilteredProjects.value.filter(project => myRoles(project).includes('committee')).length
)

function normalizedStatus(project) {
  const rawStatus = String(
    project.evaluationStatus || project.status || ''
  ).toLowerCase()

  if (rawStatus.includes('revision') || rawStatus.includes('แก้ไข')) {
    return 'revision'
  }

  const evaluationInfo = projectEvalStatusMap.value[idOf(project)]
  if (evaluationInfo?.isAllDone) {
    return 'completed'
  }

  if (['completed', 'evaluated', 'approved', 'complete'].includes(rawStatus)) {
    return 'completed'
  }

  return 'pending'
}

const pendingEvaluationCount = computed(() => evaluationStats.value.pending)

const revisionCount = computed(() =>
  termFilteredProjects.value.filter(project => normalizedStatus(project) === 'revision').length
)

const completedEvaluationCount = computed(() => evaluationStats.value.completed)

const phaseRules = {
  proposal: { advisor: true, coAdvisor: true, committee: true },
  progress1: { advisor: true, coAdvisor: true, committee: false },
  progress2: { advisor: true, coAdvisor: true, committee: false },
  finalPresentation: { advisor: true, coAdvisor: true, committee: true },
  finalDocumentation: { advisor: true, coAdvisor: true, committee: false }
}

function calculateEvaluationStats(projectSubmissionPairs) {
  let pending = 0
  let completed = 0
  const statusMap = {}

  for (const { project, submissions } of projectSubmissionPairs) {
    const pid = idOf(project)
    const roles = myRoles(project)
    const role = roles.includes('advisor')
      ? 'advisor'
      : roles.includes('coAdvisor')
        ? 'coAdvisor'
        : roles[0]

    let projPending = 0
    let projCompleted = 0

    if (role) {
      for (const submission of submissions) {
        if (!phaseRules[submission.phase]?.[role]) continue
        const version = (submission.versions || []).find(
          item => Number(item.version) === Number(submission.currentVersion)
        ) || submission.versions?.[submission.versions.length - 1]
        if (!version) continue

        const mine = (version.evaluations || []).some(item => {
          const evaluator = item.evaluator
          return idOf(evaluator) === myId.value
        })

        if (mine) {
          completed += 1
          projCompleted += 1
        } else {
          pending += 1
          projPending += 1
        }
      }
    }

    statusMap[pid] = {
      pending: projPending,
      completed: projCompleted,
      isAllDone: projCompleted > 0 && projPending === 0
    }
  }

  evaluationStats.value = { pending, completed }
  projectEvalStatusMap.value = statusMap
}

function isProjectFullyEvaluated(project) {
  const pid = idOf(project)
  const info = projectEvalStatusMap.value[pid]
  if (info && info.isAllDone) return true
  if (normalizedStatus(project) === 'completed') return true
  return false
}

function memberCount(project) {
  const accepted = Array.isArray(project.members)
    ? project.members.filter(member =>
        !member.invitationStatus || member.invitationStatus === 'accepted'
      ).length
    : 0

  return Math.max(accepted, project.leader ? 1 : 0)
}

function phaseLabelShort(phase) {
  const labels = {
    proposal: 'Proposal',
    progress1: 'Progress 1',
    progress2: 'Progress 2',
    finalPresentation: 'Final Presentation',
    finalDocumentation: 'Final Document'
  }
  return labels[phase] || phase || 'Proposal'
}

function statusLabel(project) {
  const status = normalizedStatus(project)
  if (status === 'revision') return tx('revision')
  if (status === 'completed') return locale.value === 'th' ? 'เสร็จสิ้น' : 'Completed'
  return locale.value === 'th' ? 'รอประเมิน' : 'Pending'
}

function statusClass(project) {
  return `status-${normalizedStatus(project)}`
}

function setQuickFilter(type) {
  if (type === 'pending') statusFilter.value = 'pending'
  else if (type === 'revision') statusFilter.value = 'revision'
  else {
    roleFilter.value = 'committee'
    statusFilter.value = 'all'
  }
  currentPage.value = 1
}

async function loadData() {
  loading.value = true
  errorMessage.value = ''

  try {
    const [meResult, projectResult, invitationResult, settingsResult, degreeProgramResult] = await Promise.all([
      apiRequest('/auth/me'),
      apiRequest('/projects'),
      apiRequest('/invitations/received'),
      apiRequest('/settings').catch(() => null),
      apiRequest('/academic-programs').catch(() => ({ programs: [] }))
    ])

    currentUser.value = meResult.user || meResult.data || null
    const rawPrograms = Array.isArray(degreeProgramResult)
      ? degreeProgramResult
      : Array.isArray(degreeProgramResult?.programs)
        ? degreeProgramResult.programs
        : Array.isArray(degreeProgramResult?.data)
          ? degreeProgramResult.data
          : []
    degreePrograms.value = rawPrograms

    projects.value = Array.isArray(projectResult.data)
      ? projectResult.data
      : Array.isArray(projectResult.projects)
        ? projectResult.projects
        : []

    if (!currentUser.value) {
      throw new Error('ไม่พบข้อมูลบัญชีที่ Login อยู่ กรุณา Login ใหม่')
    }

    const assignedForEvaluation = projects.value.filter(isAssigned)
    const submissionPairs = await Promise.all(
      assignedForEvaluation.map(async project => {
        try {
          const result = await apiRequest(`/submissions/project/${encodeURIComponent(idOf(project))}`)
          const rows = Array.isArray(result.data) ? result.data
            : Array.isArray(result.submissions) ? result.submissions : []
          return { project, submissions: rows }
        } catch (error) {
          console.error('Could not load evaluation count for project', idOf(project), error)
          return { project, submissions: [] }
        }
      })
    )
    calculateEvaluationStats(submissionPairs)

    const rawInvitations = Array.isArray(invitationResult)
      ? invitationResult
      : Array.isArray(invitationResult.data)
        ? invitationResult.data
        : Array.isArray(invitationResult.invitations)
          ? invitationResult.invitations
          : Array.isArray(invitationResult.data?.invitations)
            ? invitationResult.data.invitations
            : []

    invitations.value = rawInvitations
      .filter(item => String(item.status || 'pending').toLowerCase() === 'pending')
      .filter(item => ['advisor', 'coAdvisor', 'committee'].includes(item.invitedRole || item.role))
      .map(item => {
        const rawProject = item.project || {}
        const fullProject = projects.value.find(p => idOf(p) === idOf(rawProject)) || rawProject
        const sender = item.invitedBy || item.sender || item.student || fullProject.leader || {}
        const role = item.invitedRole || item.role || 'advisor'
        const roleLabels = {
          advisor: 'Advisor',
          coAdvisor: 'Co-Advisor',
          committee: 'Committee'
        }
        const createdAt = item.createdAt ? new Date(item.createdAt) : null
        const timeLabel = createdAt && !Number.isNaN(createdAt.getTime())
          ? createdAt.toLocaleString(locale.value === 'th' ? 'th-TH' : 'en-US', {
              dateStyle: 'medium',
              timeStyle: 'short'
            })
          : ''

        const memberSet = new Set()
        if (fullProject.leader) {
          const leaderId = extractStudentIdFromEmail(fullProject.leader)
          if (leaderId) memberSet.add(leaderId)
        }
        if (Array.isArray(fullProject.members)) {
          fullProject.members.forEach(m => {
            const mId = extractStudentIdFromEmail(m)
            if (mId) memberSet.add(mId)
          })
        }
        const memberStudentIds = Array.from(memberSet)

        const sourcesForMeta = [item, fullProject, fullProject.leader, sender]
        const rawDegreeProgram = pickFirstValue(sourcesForMeta, ['degreeProgram', 'program', 'degree'])
        const rawMajor = pickFirstValue(sourcesForMeta, ['major', 'department', 'majorCode'])

        return {
          id: item._id || item.id,
          projectName: fullProject.projectNameEN || fullProject.projectNameTH || fullProject.projectName || (locale.value === 'th' ? 'ไม่ระบุชื่อโครงการ' : 'Untitled Project'),
          projectNameTH: fullProject.projectNameTH || '',
          groupLabel: fullProject.projectNameTH || fullProject.projectNameEN || '',
          description: fullProject.description || item.projectDescription || '',
          degreeProgram: rawDegreeProgram,
          degreeProgramLabel: formatDegreeProgram(rawDegreeProgram),
          major: rawMajor,
          majorLabel: formatMajor(rawMajor),
          academicYear: fullProject.academicYear || '',
          semester: fullProject.semester || '',
          studentName: extractStudentIdFromEmail(sender) || 'Student',
          memberStudentIds,
          members: memberStudentIds.length || (Array.isArray(fullProject.members) ? fullProject.members.length : 0),
          message: item.message || item.note || '',
          role,
          roleLabel: roleLabels[role] || role,
          timeLabel
        }
      })

    const sysSettings = settingsResult?.data || settingsResult || {}
    if (selectedYear.value === 'all') {
      if (sysSettings.academicYear) {
        selectedYear.value = String(sysSettings.academicYear)
      } else if (availableYears.value.length > 0) {
        selectedYear.value = availableYears.value[0]
      }
    }
  } catch (error) {
    evaluationStats.value = { pending: 0, completed: 0 }
    projectEvalStatusMap.value = {}
    errorMessage.value = `${error.message} — ตรวจสอบ Backend, Token และ API`
  } finally {
    loading.value = false
  }
}

function openEvaluation(project) {
  const projectId = String(project?._id || project?.id || '').trim()
  if (!projectId) {
    errorMessage.value = 'ไม่พบรหัสโครงงาน จึงไม่สามารถเปิดหน้าให้คะแนนได้'
    return
  }

  router.push(`/instructor/evaluations/${encodeURIComponent(projectId)}`).catch(error => {
    console.error('Could not open evaluation workspace:', error)
    errorMessage.value = 'เปิดหน้าให้คะแนนไม่สำเร็จ กรุณาตรวจสอบ Route ของ Instructor Evaluation'
  })
}

async function respondInvitation(invitation, decision) {
  try {
    await apiRequest(`/invitations/${invitation.id}/respond`, {
      method: 'PATCH',
      body: JSON.stringify({ status: decision })
    })
    invitations.value = invitations.value.filter(item => item.id !== invitation.id)
    if (selectedInvitation.value?.id === invitation.id) {
      selectedInvitation.value = null
    }
    await loadData()
  } catch (error) {
    errorMessage.value = `${error.message} — ไม่สามารถ${decision === 'accepted' ? 'ตอบรับ' : 'ปฏิเสธ'}คำเชิญได้`
  }
}

onMounted(loadData)
</script>

<style scoped>
* { box-sizing: border-box; }

.lecturer-dashboard {
  position: relative;
  isolation: isolate;
  min-height: 100vh;
  overflow: hidden;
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
  width: min(100%, 1600px);
  margin: 0 auto;
  padding: 42px 32px 56px;
}

.hero, .panel-heading, .heading-title, .hero-actions,
.invitation-row, .invitation-actions, .action-row {
  display: flex;
  align-items: center;
}

.hero {
  justify-content: space-between;
  gap: 24px;
  margin-bottom: 26px;
}

.eyebrow {
  margin: 0 0 8px;
  color: #667eea;
  font-size: 12px;
  font-weight: 800;
  letter-spacing: 1.5px;
}

h1 {
  margin: 0;
  color: #17233d;
  font-size: clamp(30px, 3vw, 38px);
  font-weight: 800;
  letter-spacing: -0.7px;
}

.hero-subtitle {
  margin: 8px 0 0;
  color: #8290aa;
  font-size: 15px;
}

.hero-subtitle strong {
  color: #263d70;
  font-weight: 700;
}

.hero-actions { gap: 10px; flex-wrap: wrap; justify-content: flex-end; }

.term-badges {
  display: inline-flex;
  align-items: center;
  gap: 8px;
}

.term-select {
  height: 38px;
  border: 1px solid #dce5fa;
  border-radius: 999px;
  padding: 0 14px;
  color: #263d70;
  background: #fff;
  font-family: inherit;
  font-size: 13px;
  font-weight: 700;
  cursor: pointer;
  outline: none;
  box-shadow: 0 2px 8px rgba(36, 59, 104, .04);
}

.term-select:focus {
  border-color: #4f7fe8;
}

.account-role {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  border: 1px solid #dce5fa;
  border-radius: 999px;
  padding: 9px 14px;
  color: #365aab;
  background: #fff;
  font-size: 13px;
  font-weight: 700;
}

.role-dot { width: 8px; height: 8px; border-radius: 50%; background: #4f7fe8; }

.refresh-btn {
  border: 0;
  border-radius: 10px;
  padding: 10px 16px;
  color: #fff;
  background: #263d70;
  cursor: pointer;
  font-size: 14px;
  font-weight: 700;
}

.refresh-btn:disabled { opacity: .6; cursor: wait; }
.refresh-icon { margin-right: 6px; font-size: 17px; }

.stats-grid {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 16px;
  margin-bottom: 20px;
}

.stat-card {
  display: flex;
  align-items: center;
  gap: 15px;
  min-height: 106px;
  padding: 20px;
  border: 1px solid rgba(226, 233, 248, .9);
  border-radius: 18px;
  box-shadow: 0 8px 24px rgba(36, 59, 104, .06);
}

.stat-blue { background: linear-gradient(120deg, #e7f0ff, #f5f8ff); }
.stat-purple { background: linear-gradient(120deg, #f0eaff, #faf7ff); }
.stat-orange { background: linear-gradient(120deg, #fff3df, #fffaf1); }
.stat-green { background: linear-gradient(120deg, #e5f8f2, #f5fffb); }

.stat-icon {
  display: grid;
  flex: 0 0 58px;
  width: 58px;
  height: 58px;
  place-items: center;
  border-radius: 50%;
  background: rgba(255,255,255,.75);
  font-size: 30px;
  font-weight: 700;
}

.stat-blue .stat-icon, .stat-blue .stat-arrow { color: #2468e8; }
.stat-purple .stat-icon, .stat-purple .stat-arrow { color: #8654df; }
.stat-orange .stat-icon, .stat-orange .stat-arrow { color: #df941e; }
.stat-green .stat-icon, .stat-green .stat-arrow { color: #169b72; }

.stat-content { display: flex; flex-direction: column; gap: 3px; }
.stat-content strong { color: #17233d; font-size: 30px; line-height: 1; }
.stat-content span { color: #52617c; font-size: 14px; font-weight: 600; }
.stat-arrow { margin-left: auto; font-size: 30px; }

.top-grid {
  display: grid;
  grid-template-columns: minmax(0, 2.1fr) minmax(280px, .9fr);
  gap: 16px;
  margin-bottom: 18px;
}

.panel {
  min-width: 0;
  padding: 22px 24px;
  border: 1px solid #e4eaf5;
  border-radius: 18px;
  background: #fff;
  box-shadow: 0 8px 25px rgba(36, 59, 104, .06);
}

.panel-heading {
  justify-content: space-between;
  gap: 16px;
}

.heading-title { min-width: 0; gap: 12px; }
.heading-icon {
  display: grid;
  flex: 0 0 40px;
  width: 40px;
  height: 40px;
  place-items: center;
  border-radius: 12px;
  font-size: 21px;
  font-weight: 800;
}
.blue-icon { color: #286ce5; background: #edf4ff; }
.orange-icon { color: #df941e; background: #fff5e5; }

h2 { margin: 0; color: #1b2b4a; font-size: 22px; font-weight: 800; }
.panel-heading p, .heading-title p { margin: 4px 0 0; color: #8a97ad; font-size: 14px; }
.count-badge {
  display: inline-grid;
  min-width: 24px;
  height: 24px;
  padding: 0 7px;
  place-items: center;
  border-radius: 99px;
  color: #fff;
  background: #ed515b;
  font-size: 13px;
  font-weight: 800;
}

.empty-invitations, .empty-projects {
  display: flex;
  min-height: 150px;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 22px;
  text-align: center;
}
.empty-icon {
  display: grid;
  width: 44px;
  height: 44px;
  margin-bottom: 10px;
  place-items: center;
  border-radius: 14px;
  color: #4f7fe8;
  background: #edf3ff;
  font-size: 24px;
}
.empty-invitations strong, .empty-projects strong { color: #35435d; font-size: 15px; }
.empty-invitations p, .empty-projects p { max-width: 390px; margin: 6px 0 0; color: #8a97ad; font-size: 14px; line-height: 1.6; }

.invitation-list { margin-top: 15px; }
.invitation-row {
  gap: 12px;
  padding: 13px 0;
  border-top: 1px solid #edf1f7;
}
.project-icon {
  display: grid;
  flex: 0 0 38px;
  width: 38px;
  height: 38px;
  place-items: center;
  border-radius: 12px;
  color: #286ce5;
  background: #edf4ff;
  font-size: 21px;
}
.invitation-info { display: flex; min-width: 150px; flex: 1; flex-direction: column; gap: 4px; }
.invitation-info strong { color: #1b2b4a; font-size: 14px; }
.invitation-info span, .invitation-time { color: #8491a8; font-size: 12px; }
.invitation-time { white-space: nowrap; }

.role-pill {
  display: inline-flex;
  align-items: center;
  width: fit-content;
  border-radius: 99px;
  padding: 5px 11px;
  font-size: 12px;
  font-weight: 700;
  white-space: nowrap;
}
.role-pill.advisor { color: #1d4ed8; background: #eff6ff; }
.role-pill.coAdvisor { color: #0e7490; background: #ecfeff; }
.role-pill.committee { color: #7e22ce; background: #faf5ff; }

.invitation-actions { gap: 6px; }
.detail-btn, .accept-btn, .decline-btn {
  border-radius: 8px;
  padding: 7px 11px;
  cursor: pointer;
  font-size: 12px;
  font-weight: 800;
  white-space: nowrap;
}
.detail-btn { border: 1px solid #dce4f1; color: #475569; background: #f8fafc; }
.detail-btn:hover { background: #eef2ff; color: #286ce5; border-color: #bfdbfe; }
.accept-btn { border: 1px solid #286ce5; color: #fff; background: #286ce5; }
.decline-btn { border: 1px solid #f1a4a4; color: #d64c55; background: #fff; }

/* Admin-style Filter Toolbar */
.admin-filter-toolbar {
  display: flex;
  align-items: flex-end;
  gap: 12px;
  flex-wrap: wrap;
  margin-top: 20px;
}

.admin-search-box {
  position: relative;
  flex: 1 1 280px;
  min-width: 220px;
}

.admin-search-box .search-svg {
  position: absolute;
  left: 14px;
  top: 50%;
  transform: translateY(-50%);
  color: #94a3b8;
  pointer-events: none;
}

.admin-search-box input {
  width: 100%;
  height: 42px;
  padding: 0 14px 0 40px;
  border: 1px solid #e2e8f0;
  border-radius: 10px;
  background: #fff;
  color: #1e293b;
  font-family: inherit;
  font-size: 13.5px;
  outline: none;
  transition: border-color 0.15s ease, box-shadow 0.15s ease;
}

.admin-search-box input:focus {
  border-color: #3b82f6;
  box-shadow: 0 0 0 3px rgba(59, 130, 246, 0.1);
}

.admin-filter-group {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.admin-filter-group label {
  color: #334155;
  font-size: 12px;
  font-weight: 700;
}

.admin-toolbar-select {
  height: 42px;
  min-width: 120px;
  padding: 0 12px;
  border: 1px solid #e2e8f0;
  border-radius: 10px;
  background: #fff;
  color: #1e293b;
  font-family: inherit;
  font-size: 13.5px;
  font-weight: 500;
  cursor: pointer;
  outline: none;
}

.admin-toolbar-select:focus {
  border-color: #3b82f6;
}

.admin-toolbar-actions {
  display: inline-flex;
  align-items: center;
  gap: 10px;
}

.admin-refresh-btn {
  display: inline-flex;
  align-items: center;
  gap: 7px;
  height: 42px;
  padding: 0 16px;
  border: 1px solid #e2e8f0;
  border-radius: 10px;
  background: #fff;
  color: #1d4ed8;
  font-family: inherit;
  font-size: 13.5px;
  font-weight: 700;
  cursor: pointer;
  transition: background-color 0.15s ease;
}

.admin-refresh-btn:hover:not(:disabled) {
  background: #f8fafc;
}

/* Table Styles */
.table-wrap { overflow-x: auto; margin-top: 18px; }
table { width: 100%; min-width: 1060px; border-collapse: collapse; }
th {
  padding: 14px 14px;
  color: #475569;
  background: #f8fafc;
  text-align: left;
  font-size: 12.5px;
  font-weight: 700;
  white-space: nowrap;
}
th.text-center, td.text-center { text-align: center; }
th:first-child { border-radius: 10px 0 0 10px; }
th:last-child { border-radius: 0 10px 10px 0; }
td {
  padding: 16px 14px;
  border-bottom: 1px solid #f1f5f9;
  color: #334155;
  font-size: 14px;
  vertical-align: middle;
}

.project-name { color: #0f172a; font-size: 14.5px; font-weight: 700; }
.project-cell small { display: block; margin-top: 3px; color: #64748b; font-size: 12.5px; }

/* Department Pill */
.dept-pill {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  padding: 5px 12px 5px 6px;
  border-radius: 999px;
  background: #eff6ff;
  color: #1d4ed8;
  font-size: 12.5px;
  font-weight: 700;
  white-space: nowrap;
}

.dept-code {
  display: inline-grid;
  place-items: center;
  min-width: 24px;
  height: 24px;
  padding: 0 5px;
  border-radius: 999px;
  background: #1d4ed8;
  color: #fff;
  font-size: 10.5px;
  font-weight: 800;
}

.year-cell {
  font-weight: 700;
  color: #1e293b;
}

/* Semester Pill */
.semester-pill {
  display: inline-flex;
  align-items: center;
  padding: 5px 12px;
  border-radius: 999px;
  background: #f3e8ff;
  color: #7e22ce;
  font-size: 12px;
  font-weight: 700;
  white-space: nowrap;
}

/* Current Phase Pill (ช่องแยกบอกขั้นตอน) */
.phase-pill {
  display: inline-flex;
  align-items: center;
  padding: 5px 12px;
  border-radius: 999px;
  background: #eef2ff;
  color: #4338ca;
  font-size: 12px;
  font-weight: 700;
  white-space: nowrap;
}

/* Member Pill */
.member-pill {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 5px 12px;
  border-radius: 999px;
  background: #f1f5f9;
  color: #334155;
  font-size: 13px;
  font-weight: 700;
}

.role-stack { display: flex; flex-wrap: wrap; gap: 4px; }
.center-stack { justify-content: center; }

/* Status Pill */
.status-pill {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  border-radius: 999px;
  padding: 5px 12px;
  font-size: 12px;
  font-weight: 700;
  white-space: nowrap;
}
.status-dot {
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: currentColor;
}
.status-pending { color: #b45309; background: #fef3c7; }
.status-revision { color: #c2410c; background: #ffedd5; }
.status-completed { color: #15803d; background: #dcfce7; }

/* ปุ่มให้คะแนนในคอลัมน์ Actions (เปลี่ยนสีตามสถานะประเมินครบ/รอประเมิน) */
.eval-action-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  min-width: 118px;
  padding: 8px 14px;
  border-radius: 10px;
  font-family: inherit;
  font-size: 13px;
  font-weight: 700;
  cursor: pointer;
  white-space: nowrap;
  transition: all 0.18s ease;
}

/* สถานะ: ยังให้คะแนนไม่ครบ -> ปุ่มสีน้ำเงินเด่นชัด */
.eval-action-btn.is-pending {
  border: 1px solid #2563eb;
  background: #2563eb;
  color: #ffffff;
  box-shadow: 0 2px 8px rgba(37, 99, 235, 0.25);
}

.eval-action-btn.is-pending:hover {
  background: #1d4ed8;
  border-color: #1d4ed8;
  transform: translateY(-1px);
  box-shadow: 0 4px 12px rgba(29, 78, 216, 0.32);
}

.eval-action-btn .btn-arrow {
  font-size: 13px;
  font-weight: 800;
  opacity: 0.9;
}

/* สถานะ: ให้คะแนนครบแล้ว -> ปุ่มเปลี่ยนเป็นสีเขียว */
.eval-action-btn.is-completed {
  border: 1px solid #86efac;
  background: #ecfdf5;
  color: #15803d;
}

.eval-action-btn.is-completed:hover {
  background: #dcfce7;
  border-color: #4ade80;
}

/* Admin-style Pagination Footer */
.admin-pagination {
  display: flex;
  align-items: center;
  justify-content: flex-end;
  gap: 14px;
  margin-top: 16px;
  padding-top: 14px;
  border-top: 1px solid #edf1f7;
  color: #334155;
  font-size: 14px;
}

.admin-page-label {
  color: #475569;
  font-weight: 500;
}

.admin-page-select {
  height: 40px;
  min-width: 72px;
  padding: 0 12px;
  border: 1px solid #cbd5e1;
  border-radius: 10px;
  background: #fff;
  color: #1e293b;
  font-family: inherit;
  font-size: 14px;
  font-weight: 500;
  cursor: pointer;
  outline: none;
}

.admin-page-select:focus {
  border-color: #4f7fe8;
}

.admin-page-range {
  margin: 0 8px;
  color: #334155;
  font-weight: 500;
  white-space: nowrap;
}

.admin-nav-btns {
  display: inline-flex;
  align-items: center;
  gap: 4px;
}

.admin-nav-btn {
  display: inline-grid;
  place-items: center;
  width: 34px;
  height: 34px;
  border: 0;
  border-radius: 8px;
  background: transparent;
  color: #475569;
  cursor: pointer;
  transition: background-color 0.15s ease, color 0.15s ease;
}

.admin-nav-btn:hover:not(:disabled) {
  background: #f1f5f9;
  color: #1e293b;
}

.admin-nav-btn:disabled {
  color: #cbd5e1;
  cursor: not-allowed;
}

.action-list { margin-top: 12px; }
.action-row {
  width: 100%;
  gap: 10px;
  padding: 14px 6px;
  border: 0;
  border-top: 1px solid #edf1f7;
  color: #394861;
  background: transparent;
  text-align: left;
  cursor: pointer;
  font-size: 14px;
  transition: background-color .15s ease;
}
.action-row:hover {
  background-color: #f8faff;
}
.action-row > span:nth-child(2) { flex: 1; }
.action-row b {
  border-radius: 9px;
  padding: 5px 10px;
  color: #4e6388;
  background: #f1f5fc;
  font-size: 13px;
}
.action-symbol {
  display: grid;
  width: 32px;
  height: 32px;
  place-items: center;
  border-radius: 50%;
  font-size: 16px;
}
.orange-symbol { color: #d98b17; background: #fff3df; }
.purple-symbol { color: #8654df; background: #f3ebff; }
.blue-symbol { color: #286ce5; background: #edf4ff; }

.filter-select {
  min-height: 38px;
  border: 1px solid #dce4f1;
  border-radius: 9px;
  outline: none;
  color: #4b5b77;
  background: #fff;
  font-family: inherit;
  font-size: 13px;
  padding: 0 10px;
}
.compact-select {
  min-height: 34px;
  font-size: 12px;
}

.footnote { margin: 13px 2px 0; color: #8995a9; font-size: 12px; }

/* Modal Styles */
.modal-backdrop {
  position: fixed;
  inset: 0;
  z-index: 50;
  display: grid;
  place-items: center;
  padding: 20px;
  background: rgba(20, 33, 59, 0.5);
  backdrop-filter: blur(4px);
}

.detail-modal {
  position: relative;
  width: min(600px, 100%);
  max-height: 85vh;
  overflow-y: auto;
  padding: 28px;
  border: 1px solid #e4eaf5;
  border-radius: 20px;
  background: #fff;
  box-shadow: 0 24px 60px rgba(16, 30, 59, 0.2);
}

.modal-close {
  position: absolute;
  top: 16px;
  right: 16px;
  width: 34px;
  height: 34px;
  border: 0;
  border-radius: 10px;
  color: #64748b;
  background: #f1f5f9;
  font-size: 22px;
  cursor: pointer;
}

.modal-subtitle {
  margin: 4px 0 0;
  color: #64748b;
  font-size: 14px;
}

.detail-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 14px;
  margin: 20px 0;
  padding: 16px;
  border-radius: 14px;
  background: #f8fafc;
}

.detail-grid div {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.detail-grid small {
  color: #8b98ad;
  font-size: 11px;
  font-weight: 700;
}

.detail-grid strong {
  color: #1e293b;
  font-size: 14px;
}

.detail-section {
  margin-top: 16px;
}

.detail-section h3 {
  margin: 0 0 6px;
  font-size: 14px;
  color: #1e293b;
}

.detail-section p {
  margin: 0;
  font-size: 13px;
  color: #475569;
  line-height: 1.6;
}

.member-detail-list {
  margin: 0;
  padding-left: 18px;
  font-size: 13px;
  color: #475569;
  line-height: 1.6;
}

.student-msg-box {
  padding: 10px 12px;
  border-left: 3px solid #3b82f6;
  background: #f1f5f9;
  border-radius: 0 8px 8px 0;
}

.modal-actions {
  display: flex;
  justify-content: flex-end;
  gap: 10px;
  margin-top: 24px;
}

.modal-actions button {
  padding: 9px 18px;
  font-size: 13px;
}

.alert { margin: 18px 0; border-radius: 10px; padding: 13px 15px; font-size: 14px; }
.error { color: #a62e2e; background: #fff0f0; border: 1px solid #ffd7d7; }
.loading-state { display: flex; align-items: center; justify-content: center; gap: 10px; padding: 60px; color: #71809a; font-size: 14px; }
.loader { width: 18px; height: 18px; border: 2px solid #dbe5f8; border-top-color: #4f7fe8; border-radius: 50%; animation: spin .8s linear infinite; }
@keyframes spin { to { transform: rotate(360deg); } }

@media (max-width: 1100px) {
  .top-grid { grid-template-columns: 1fr; }
  .stats-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); }
}
@media (max-width: 700px) {
  .page { padding: 25px 14px 40px; }
  .hero { align-items: flex-start; flex-direction: column; }
  .hero-actions { justify-content: flex-start; }
  .stats-grid { grid-template-columns: 1fr 1fr; gap: 9px; }
  .stat-card { min-height: 90px; padding: 13px; gap: 9px; }
  .stat-icon { flex-basis: 42px; width: 42px; height: 42px; font-size: 23px; }
  .stat-content strong { font-size: 23px; }
  .stat-content span { font-size: 12px; }
  .stat-arrow { display: none; }
  .panel { padding: 15px; }
  .panel-heading { align-items: flex-start; flex-wrap: wrap; }
  .invitation-row { align-items: flex-start; flex-wrap: wrap; }
  .invitation-info { flex-basis: calc(100% - 55px); }
  .invitation-actions { margin-left: 50px; }
  .invitation-time { margin-left: 50px; }
  .admin-filter-toolbar { align-items: stretch; }
  .admin-search-box { flex-basis: 100%; }
  .admin-filter-group { flex: 1 1 45%; }
  .detail-grid { grid-template-columns: 1fr; }
  .admin-pagination { justify-content: space-between; flex-wrap: wrap; }
}
</style>