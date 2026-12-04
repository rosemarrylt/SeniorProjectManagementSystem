<template>
  <div class="sp-page">
    <div class="sp-container">
      <!-- Loading State -->
      <div v-if="loading" class="sp-state">
        <v-progress-circular indeterminate color="primary" size="40" />
        <p class="mt-3 text-medium-emphasis">{{ t('loadingProjectData') }}</p>
      </div>

      <!-- Error State -->
      <v-alert
        v-else-if="errorMessage"
        type="error"
        variant="tonal"
        class="mb-4"
        rounded="lg"
      >
        {{ errorMessage }}
      </v-alert>

      <!-- Empty State -->
      <v-card v-else-if="!project" class="sp-empty-card" rounded="xl" elevation="0">
        <div class="sp-empty-icon">
          <v-icon size="42" color="primary">mdi-folder-plus-outline</v-icon>
        </div>
        <h2>{{ t('noProjectTitle') }}</h2>
        <p>{{ t('noProjectDesc') }}</p>
        <v-btn
          v-if="canCreateProject"
          color="primary"
          size="large"
          rounded="lg"
          prepend-icon="mdi-plus"
          :to="{ name: 'create-project' }"
        >
          {{ t('createProject') }}
        </v-btn>
        <p v-else class="text-caption text-medium-emphasis mt-3">
          {{ t('inviteeProjectMissing') }}
        </p>
      </v-card>

      <!-- Main Project Content -->
      <template v-else>
        <!-- Hero Header -->
        <div class="sp-hero">
          <div class="sp-hero-content">
            <div class="sp-hero-badges">
              <span class="sp-badge sp-badge-course">
                {{ projectCourseLabel }}
              </span>
              <span class="sp-badge sp-badge-status" :class="`status-${displayProjectStatus}`">
                {{ statusLabel(displayProjectStatus) }}
              </span>
              <span v-if="project.projectType" class="sp-badge sp-badge-type">
                {{ projectTypeLabel(project.projectType) }}
              </span>
            </div>

            <h1 class="sp-title-en">{{ project.projectNameEN || '-' }}</h1>
            <p v-if="project.projectNameTH" class="sp-title-th">{{ project.projectNameTH }}</p>

            <div class="sp-hero-actions">
              <v-btn
                v-if="isLeader"
                color="white"
                variant="flat"
                class="text-primary font-weight-bold"
                rounded="lg"
                prepend-icon="mdi-pencil-outline"
                @click="openEditDialog"
              >
                {{ t('editProject') }}
              </v-btn>
              <v-btn
                color="white"
                variant="outlined"
                rounded="lg"
                prepend-icon="mdi-file-upload-outline"
                :to="{ name: 'student-submissions' }"
              >
                {{ t('goToSubmissions') }}
              </v-btn>
            </div>
          </div>
        </div>

        <!-- Content Grid -->
        <div class="sp-grid">
          <!-- Left Column -->
          <div class="sp-main-col">
            <!-- Project Overview -->
            <v-card class="sp-card" rounded="xl" elevation="0">
              <div class="sp-card-header">
                <v-icon color="primary" class="mr-2">mdi-text-box-outline</v-icon>
                <h3>{{ t('projectOverview') }}</h3>
              </div>
              <v-divider />
              <div class="sp-card-body">
                <div class="sp-info-block mb-5">
                  <span class="sp-label">{{ t('projectDescription') }}</span>
                  <p class="sp-description">{{ project.description || t('noDescription') }}</p>
                </div>

                <div class="sp-meta-grid">
                  <div class="sp-meta-item">
                    <span class="sp-label">{{ isThai ? 'รายวิชา / ขั้นตอน' : 'COURSE / STAGE' }}</span>
                    <strong>{{ projectCourseLabel }}</strong>
                  </div>
                  <div class="sp-meta-item">
                    <span class="sp-label">{{ t('degreeProgram') }}</span>
                    <strong>{{ resolvedProgramLabel }}</strong>
                  </div>
                  <div class="sp-meta-item">
                    <span class="sp-label">{{ t('majorDepartment') }}</span>
                    <strong>{{ resolvedDepartmentLabel }}</strong>
                  </div>
                  <div class="sp-meta-item">
                    <span class="sp-label">{{ t('academicYear') }}</span>
                    <strong>{{ project.academicYear || '-' }}</strong>
                  </div>
                  <div class="sp-meta-item">
                    <span class="sp-label">{{ t('semester') }}</span>
                    <strong>{{ semesterLabel(project.semester) }}</strong>
                  </div>
                  <div class="sp-meta-item">
                    <span class="sp-label">{{ t('projectType') }}</span>
                    <strong>{{ projectTypeLabel(project.projectType) }}</strong>
                  </div>
                  <div class="sp-meta-item">
                    <span class="sp-label">{{ t('currentPhase') }}</span>
                    <strong>{{ phaseLabel(project.currentPhase) }}</strong>
                  </div>
                  <div class="sp-meta-item">
                    <span class="sp-label">{{ t('projectStatus') }}</span>
                    <strong>{{ statusLabel(displayProjectStatus) }}</strong>
                  </div>
                </div>
              </div>
            </v-card>

            <!-- Project Members -->
            <v-card class="sp-card" rounded="xl" elevation="0">
              <div class="sp-card-header">
                <v-icon color="primary" class="mr-2">mdi-account-group-outline</v-icon>
                <h3>{{ t('projectMembers') }}</h3>
                <v-spacer />
                <v-chip size="small" color="primary" variant="tonal">
                  {{ totalMembersCount }} / 5 {{ t('membersUnit') }}
                </v-chip>
              </div>
              <v-divider />
              <div class="sp-card-body">
                <!-- Leader -->
                <div v-if="project.leader" class="sp-member-row is-leader">
                  <div class="sp-avatar leader-avatar">
                    <v-icon size="20">mdi-account</v-icon>
                  </div>
                  <div class="sp-member-info">
                    <strong>{{ displayName(project.leader) }}</strong>
                    <span>{{ project.leader.studentId || project.leader.email || '-' }}</span>
                  </div>
                  <v-chip size="small" color="primary" variant="tonal">{{ t('leader') }}</v-chip>
                </div>

                <!-- Other Members -->
                <div
                  v-for="member in projectMembers"
                  :key="member.id"
                  class="sp-member-row"
                >
                  <div class="sp-avatar">
                    <v-icon size="20">mdi-account</v-icon>
                  </div>
                  <div class="sp-member-info">
                    <strong>{{ member.name }}</strong>
                    <span>{{ member.sub }}</span>
                  </div>
                  <div class="d-flex align-center ga-2">
                    <v-chip
                      size="x-small"
                      :color="invitationStatusColor(member.invitationStatus)"
                      variant="tonal"
                    >
                      {{ invitationStatusLabel(member.invitationStatus) }}
                    </v-chip>
                    <v-chip size="small" variant="outlined">{{ t('memberRole') }}</v-chip>
                  </div>
                </div>

                <p v-if="!project.leader && projectMembers.length === 0" class="text-medium-emphasis ma-0">
                  {{ t('noMembersData') }}
                </p>
              </div>
            </v-card>
          </div>

          <!-- Right Column -->
          <div class="sp-side-col">
            <!-- Supervisors -->
            <v-card class="sp-card" rounded="xl" elevation="0">
              <div class="sp-card-header">
                <v-icon color="primary" class="mr-2">mdi-school-outline</v-icon>
                <h3>{{ t('supervisors') }}</h3>
              </div>
              <v-divider />
              <div class="sp-card-body">
                <!-- Advisor -->
                <div class="sp-supervisor-item">
                  <span class="sp-label">{{ t('advisor') }}</span>
                  <div class="sp-person-box">
                    <div class="sp-avatar">
                      <v-icon size="18">mdi-account-tie</v-icon>
                    </div>
                    <div class="sp-member-info">
                      <strong>{{ advisorDisplay ? displayName(advisorDisplay.person) : t('notAssigned') }}</strong>
                      <span>{{ advisorDisplay?.person?.email || t('notAssigned') }}</span>
                      <v-chip
                        v-if="advisorDisplay"
                        size="x-small"
                        :color="invitationStatusColor(advisorDisplay.status)"
                        variant="tonal"
                        class="mt-1"
                        style="width: fit-content;"
                      >
                        {{ invitationStatusLabel(advisorDisplay.status) }}
                      </v-chip>
                    </div>
                  </div>
                </div>

                <!-- Co-Advisor -->
                <div class="sp-supervisor-item mt-4">
                  <span class="sp-label">{{ t('coAdvisor') }}</span>
                  <div class="sp-person-box">
                    <div class="sp-avatar">
                      <v-icon size="18">mdi-account-tie-outline</v-icon>
                    </div>
                    <div class="sp-member-info">
                      <strong>{{ coAdvisorDisplay ? displayName(coAdvisorDisplay.person) : t('notAssigned') }}</strong>
                      <span>{{ coAdvisorDisplay?.person?.email || t('notAssigned') }}</span>
                      <v-chip
                        v-if="coAdvisorDisplay"
                        size="x-small"
                        :color="invitationStatusColor(coAdvisorDisplay.status)"
                        variant="tonal"
                        class="mt-1"
                        style="width: fit-content;"
                      >
                        {{ invitationStatusLabel(coAdvisorDisplay.status) }}
                      </v-chip>
                    </div>
                  </div>
                </div>
              </div>
            </v-card>

            <!-- Committee -->
            <v-card class="sp-card" rounded="xl" elevation="0">
              <div class="sp-card-header">
                <v-icon color="primary" class="mr-2">mdi-gavel</v-icon>
                <h3>{{ t('committee') }}</h3>
              </div>
              <v-divider />
              <div class="sp-card-body">
                <div v-if="committeeMembers.length > 0" class="sp-committee-list">
                  <div
                    v-for="person in committeeMembers"
                    :key="person._id"
                    class="sp-person-box"
                  >
                    <div class="sp-avatar">
                      <v-icon size="18">mdi-account-check-outline</v-icon>
                    </div>
                    <div class="sp-member-info">
                      <strong>{{ displayName(person) }}</strong>
                      <span>{{ person.email || '-' }}</span>
                    </div>
                    <v-chip
                      size="x-small"
                      :color="invitationStatusColor(person.invitationStatus)"
                      variant="tonal"
                    >
                      {{ invitationStatusLabel(person.invitationStatus) }}
                    </v-chip>
                  </div>
                </div>
                <p v-else class="text-medium-emphasis ma-0">
                  {{ t('noCommitteeAssigned') }}
                </p>
              </div>
            </v-card>
          </div>
        </div>
      </template>
    </div>

    <!-- Edit Project Dialog -->
    <v-dialog v-model="editDialog" max-width="640" persistent>
      <v-card rounded="xl">
        <v-card-title class="pa-5 font-weight-bold">
          {{ t('editProjectInfo') }}
        </v-card-title>
        <v-divider />
        <v-card-text class="pa-5">
          <v-alert
            v-if="editError"
            type="error"
            variant="tonal"
            class="mb-4"
            rounded="lg"
          >
            {{ editError }}
          </v-alert>

          <v-alert
            v-if="isStructureLocked"
            type="info"
            variant="tonal"
            class="mb-4"
            rounded="lg"
          >
            {{
              isThai
                ? 'เริ่มการประเมินผลแล้ว คุณยังสามารถแก้ไขชื่อโครงงานและรายละเอียดได้ตามปกติ (ล็อกเฉพาะการเปลี่ยนสมาชิกและอาจารย์)'
                : 'Evaluation has started. You can still edit the project titles and description (team & advisor structure is locked).'
            }}
          </v-alert>

          <v-text-field
            v-model="editForm.projectNameTH"
            :label="t('projectNameTH')"
            variant="outlined"
            density="comfortable"
            class="mb-3"
          />
          <v-text-field
            v-model="editForm.projectNameEN"
            :label="t('projectNameEN')"
            variant="outlined"
            density="comfortable"
            class="mb-3"
          />
          <v-select
            v-model="editForm.projectType"
            :items="projectTypeOptions"
            item-title="label"
            item-value="value"
            :label="t('projectType')"
            variant="outlined"
            density="comfortable"
            :disabled="isStructureLocked"
            class="mb-3"
            @update:model-value="handleEditProjectTypeChange"
          />

          <v-autocomplete
            v-if="editForm.projectType === 'group'"
            v-model="editForm.memberIds"
            :items="studentOptions"
            item-title="title"
            item-value="value"
            :label="t('groupMembersLabel')"
            :hint="t('groupMembersHint')"
            persistent-hint
            multiple
            chips
            closable-chips
            variant="outlined"
            density="comfortable"
            :disabled="isStructureLocked"
            class="mb-3"
          />

          <v-select
            v-model="editForm.advisor"
            :items="advisorOptions"
            item-title="title"
            item-value="value"
            :label="t('advisor')"
            variant="outlined"
            density="comfortable"
            :disabled="isStructureLocked"
            class="mb-3"
          />

          <v-select
            v-model="editForm.coAdvisor"
            :items="coAdvisorOptions"
            item-title="title"
            item-value="value"
            :label="t('coAdvisorOptional')"
            variant="outlined"
            density="comfortable"
            clearable
            :disabled="isStructureLocked"
            class="mb-3"
          />

          <v-select
            v-model="editForm.committee"
            :items="committeeOptions"
            item-title="title"
            item-value="value"
            :label="t('committeeMax2')"
            :hint="t('committeeMax2Hint')"
            persistent-hint
            multiple
            chips
            closable-chips
            variant="outlined"
            density="comfortable"
            :disabled="isStructureLocked"
            class="mb-3"
          />

          <v-textarea
            v-model="editForm.description"
            :label="t('description')"
            variant="outlined"
            rows="4"
          />
        </v-card-text>
        <v-divider />
        <v-card-actions class="pa-4">
          <v-spacer />
          <v-btn variant="text" @click="editDialog = false" :disabled="savingEdit">
            {{ t('cancel') }}
          </v-btn>
          <v-btn color="primary" :loading="savingEdit" @click="saveProjectEdit">
            {{ t('saveChanges') }}
          </v-btn>
        </v-card-actions>
      </v-card>
    </v-dialog>
  </div>
</template>

<script setup>
import { computed, onMounted, reactive, ref } from 'vue'
import { getProjectPhases } from '../../utils/projectPhases.js'
import { projectAPI, authAPI, studentAPI, invitationAPI } from '@/services/api'
import { t, languageState } from '@/plugins/i18n'

const loading = ref(true)
const errorMessage = ref('')
const project = ref(null)
const currentUser = ref(null)
const projectInvitations = ref([])
const eligibleStudents = ref([])
const availableInstructors = ref([])

const editDialog = ref(false)
const savingEdit = ref(false)
const editError = ref('')
const editForm = reactive({
  projectNameTH: '',
  projectNameEN: '',
  projectType: 'individual',
  memberIds: [],
  advisor: '',
  coAdvisor: null,
  committee: [],
  description: '',
})

const isThai = computed(() => languageState.locale === 'th')

const isSeniorProject2 = computed(() => {
  if (!project.value) return false
  const phases = getProjectPhases(project.value)
  if (phases.includes('progress3') || !phases.includes('proposal')) return true

  const rawStage = String(
    project.value?.projectStage ||
    project.value?.course ||
    project.value?.part ||
    project.value?.academicTerm?.part ||
    ''
  ).toLowerCase()

  return rawStage.includes('2') || rawStage.includes('part2')
})

const projectCourseLabel = computed(() => {
  if (isSeniorProject2.value) {
    return isThai.value ? 'โครงงานพิเศษ 2 (Senior Project 2)' : 'Senior Project 2'
  }
  return isThai.value ? 'โครงงานพิเศษ 1 (Senior Project 1)' : 'Senior Project 1'
})

const displayProjectStatus = computed(() => {
  if (!project.value) return 'pending'
  const phases = getProjectPhases(project.value)
  const submissions = Array.isArray(project.value.submissions) ? project.value.submissions : []
  const allApproved = phases.length > 0 && phases.every((phase) => {
    const sub = submissions.find((s) => s.phase === phase)
    return sub?.status === 'approved'
  })
  if (allApproved) return 'completed'
  return project.value.status || 'pending'
})

function extractLocalizedValue(raw) {
  if (!raw) return ''
  if (typeof raw === 'string') return raw.trim()
  if (typeof raw === 'object') {
    return String(
      (isThai.value ? raw.nameTH || raw.labelTH || raw.titleTH : raw.nameEN || raw.labelEN || raw.titleEN) ||
      raw.nameEN ||
      raw.nameTH ||
      raw.name ||
      raw.code ||
      ''
    ).trim()
  }
  return String(raw).trim()
}

const resolvedProgramLabel = computed(() => {
  const p = project.value || {}
  const leader = typeof p.leader === 'object' && p.leader ? p.leader : {}
  const me = currentUser.value || {}

  const rawProgram =
    extractLocalizedValue(p.program) ||
    extractLocalizedValue(p.degreeProgram) ||
    extractLocalizedValue(leader.program) ||
    extractLocalizedValue(leader.degreeProgram) ||
    extractLocalizedValue(me.program) ||
    extractLocalizedValue(me.degreeProgram)

  return programLabel(rawProgram)
})

const resolvedDepartmentLabel = computed(() => {
  const p = project.value || {}
  const leader = typeof p.leader === 'object' && p.leader ? p.leader : {}
  const me = currentUser.value || {}

  const rawDept =
    extractLocalizedValue(p.department) ||
    extractLocalizedValue(p.major) ||
    extractLocalizedValue(leader.department) ||
    extractLocalizedValue(leader.major) ||
    extractLocalizedValue(me.department) ||
    extractLocalizedValue(me.major)

  return departmentLabel(rawDept)
})

const projectTypeOptions = computed(() => [
  { label: isThai.value ? 'เดี่ยว (Individual)' : 'Individual', value: 'individual' },
  { label: isThai.value ? 'กลุ่ม (Group)' : 'Group', value: 'group' },
])

function normalizeId(person) {
  if (!person) return ''
  if (typeof person === 'object') return String(person._id || person.id || '')
  return String(person)
}

const isLeader = computed(() => {
  const leaderId = normalizeId(project.value?.leader)
  const userId = normalizeId(currentUser.value)
  return Boolean(leaderId && userId && leaderId === userId)
})

const isStructureLocked = computed(() => Boolean(project.value?.structureLocked))

const canCreateProject = computed(() => {
  if (!currentUser.value) return false
  return currentUser.value.hasProject !== true
})

const studentOptions = computed(() => {
  const leaderId = normalizeId(project.value?.leader)
  const map = new Map()

  for (const s of eligibleStudents.value) {
    const id = normalizeId(s)
    if (!id || id === leaderId) continue
    map.set(id, {
      title: `${displayName(s)} (${s.studentId || s.email || ''})`,
      value: id,
    })
  }

  for (const m of projectMembers.value) {
    if (!m.id || m.id === leaderId || map.has(m.id)) continue
    map.set(m.id, {
      title: `${m.name} (${m.sub})`,
      value: m.id,
    })
  }

  return Array.from(map.values())
})

const advisorOptions = computed(() => {
  const excluded = new Set([editForm.coAdvisor, ...(editForm.committee || [])].filter(Boolean))
  return availableInstructors.value
    .filter((i) => !excluded.has(normalizeId(i)))
    .map((i) => ({
      title: `${displayName(i)} (${i.email || ''})`,
      value: normalizeId(i),
    }))
})

const coAdvisorOptions = computed(() => {
  const excluded = new Set([editForm.advisor, ...(editForm.committee || [])].filter(Boolean))
  return availableInstructors.value
    .filter((i) => !excluded.has(normalizeId(i)))
    .map((i) => ({
      title: `${displayName(i)} (${i.email || ''})`,
      value: normalizeId(i),
    }))
})

const committeeOptions = computed(() => {
  const excluded = new Set([editForm.advisor, editForm.coAdvisor].filter(Boolean))
  return availableInstructors.value
    .filter((i) => !excluded.has(normalizeId(i)))
    .map((i) => ({
      title: `${displayName(i)} (${i.email || ''})`,
      value: normalizeId(i),
    }))
})

function getInvitationInvitee(inv) {
  return inv?.invitee || inv?.recipient || inv?.toUser || inv?.user || inv?.student || inv?.staff || null
}

function getInvitationRole(inv) {
  return String(inv?.role || inv?.staffRole || inv?.inviteRole || inv?.type || '').toLowerCase()
}

const projectMembers = computed(() => {
  const leaderId = normalizeId(project.value?.leader)
  const memberMap = new Map()

  if (Array.isArray(project.value?.members)) {
    for (const item of project.value.members) {
      const userObj = item?.user || item
      const id = normalizeId(userObj)
      if (!id || id === leaderId) continue
      memberMap.set(id, {
        id,
        name: displayName(userObj),
        sub: userObj?.studentId || userObj?.email || '-',
        invitationStatus: item?.invitationStatus || 'accepted',
      })
    }
  }

  // รวมคำเชิญเพื่อนร่วมกลุ่มที่ยังรอการตอบรับ (pending)
  for (const inv of projectInvitations.value) {
    const role = getInvitationRole(inv)
    if (role && role !== 'member' && role !== 'student') continue
    const userObj = getInvitationInvitee(inv)
    const id = normalizeId(userObj)
    if (!id || id === leaderId || memberMap.has(id)) continue
    if (inv?.status === 'rejected' || inv?.status === 'declined') continue

    memberMap.set(id, {
      id,
      name: displayName(userObj),
      sub: userObj?.studentId || userObj?.email || '-',
      invitationStatus: inv?.status || 'pending',
    })
  }

  return Array.from(memberMap.values())
})

const advisorDisplay = computed(() => {
  if (project.value?.advisor) {
    return {
      person: project.value.advisor,
      status: project.value.advisorStatus || 'accepted',
    }
  }

  const pendingInv = projectInvitations.value.find((inv) => {
    const role = getInvitationRole(inv)
    return role === 'advisor' && (inv?.status === 'pending' || !inv?.status)
  })
  if (pendingInv) {
    const person = getInvitationInvitee(pendingInv)
    if (person) return { person, status: pendingInv.status || 'pending' }
  }

  return null
})

const coAdvisorDisplay = computed(() => {
  if (project.value?.coAdvisor) {
    return {
      person: project.value.coAdvisor,
      status: project.value.coAdvisorStatus || 'accepted',
    }
  }

  const pendingInv = projectInvitations.value.find((inv) => {
    const role = getInvitationRole(inv)
    return (role === 'coadvisor' || role === 'co_advisor' || role === 'co-advisor') &&
      (inv?.status === 'pending' || !inv?.status)
  })
  if (pendingInv) {
    const person = getInvitationInvitee(pendingInv)
    if (person) return { person, status: pendingInv.status || 'pending' }
  }

  return null
})

const committeeMembers = computed(() => {
  const list = Array.isArray(project.value?.committee) ? project.value.committee : []
  const invitationList = Array.isArray(project.value?.committeeInvitations)
    ? project.value.committeeInvitations
    : []

  const statusByUserId = new Map()
  for (const inv of invitationList) {
    const uid = normalizeId(inv.user)
    if (uid) statusByUserId.set(uid, inv.status || 'pending')
  }

  const resultMap = new Map()

  for (const person of list) {
    const uid = normalizeId(person)
    if (!uid) continue
    resultMap.set(uid, {
      ...(typeof person === 'object' ? person : { _id: uid }),
      _id: uid,
      invitationStatus: statusByUserId.get(uid) || 'accepted',
    })
  }

  // รวมคำเชิญกรรมการที่ยังรอการตอบรับ (pending) แม้จะมีอาจารย์ท่านอื่นให้คะแนนไปแล้ว
  for (const inv of projectInvitations.value) {
    const role = getInvitationRole(inv)
    if (role !== 'committee') continue
    if (inv?.status === 'rejected' || inv?.status === 'declined') continue

    const person = getInvitationInvitee(inv)
    const uid = normalizeId(person)
    if (!uid || resultMap.has(uid)) continue

    resultMap.set(uid, {
      ...(typeof person === 'object' ? person : { _id: uid }),
      _id: uid,
      invitationStatus: inv?.status || 'pending',
    })
  }

  return Array.from(resultMap.values())
})

const totalMembersCount = computed(() => {
  const leaderCount = project.value?.leader ? 1 : 0
  return leaderCount + projectMembers.value.length
})

function displayName(person) {
  if (!person) return '-'
  if (typeof person === 'string') {
    return person.includes('@') ? person.split('@')[0] : person
  }

  if (person.email && person.email.includes('@')) {
    return person.email.split('@')[0]
  }

  const full = `${person.firstName || ''} ${person.lastName || ''}`.trim()
  return full || person.studentId || '-'
}

function statusLabel(status) {
  const map = {
    draft: t('statusDraft'),
    pending: t('statusPending'),
    approved: t('statusApproved'),
    in_progress: t('statusInProgress'),
    completed: t('statusCompleted'),
    rejected: t('statusRejected'),
  }
  return map[status] || status || t('statusPending')
}

function invitationStatusLabel(status) {
  const map = {
    pending: isThai.value ? 'รอการตอบรับ' : 'Awaiting',
    accepted: isThai.value ? 'ยืนยันแล้ว' : 'Confirmed',
    declined: isThai.value ? 'ปฏิเสธคำเชิญ' : 'Declined',
    rejected: isThai.value ? 'ปฏิเสธคำเชิญ' : 'Declined',
  }
  return map[status] || status || '-'
}

function invitationStatusColor(status) {
  if (status === 'accepted') return 'success'
  if (status === 'declined' || status === 'rejected') return 'error'
  return 'warning'
}

function projectTypeLabel(type) {
  if (type === 'group') return isThai.value ? 'กลุ่ม (Group)' : 'Group'
  if (type === 'individual') return isThai.value ? 'เดี่ยว (Individual)' : 'Individual'
  return type || '-'
}

function programLabel(program) {
  if (!program) return '-'

  const normalized = String(program).trim().toUpperCase().replace(/\./g, '')

  if (normalized === 'BENG' || program === 'B.Eng.') {
    return isThai.value
      ? 'วิศวกรรมศาสตรบัณฑิต (Bachelor of Engineering - B.Eng.)'
      : 'Bachelor of Engineering (B.Eng.)'
  }

  if (normalized === 'BSC' || program === 'B.Sc.') {
    return isThai.value
      ? 'วิทยาศาสตรบัณฑิต (Bachelor of Science - B.Sc.)'
      : 'Bachelor of Science (B.Sc.)'
  }

  return program
}

function departmentLabel(dept) {
  if (!dept) return '-'

  const cleaned = String(dept).trim().replace(/_/g, ' ')

  if (cleaned.toLowerCase() === 'computer engineering') {
    return isThai.value
      ? 'วิศวกรรมคอมพิวเตอร์ (Computer Engineering)'
      : 'Computer Engineering'
  }

  return cleaned
    .split(/\s+/)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ')
}

function semesterLabel(sem) {
  if (!sem) return '-'
  return isThai.value ? `ภาคการศึกษาที่ ${sem}` : `Semester ${sem}`
}

function phaseLabel(phase) {
  if (!phase) return '-'
  return phase.charAt(0).toUpperCase() + phase.slice(1)
}

async function loadProject() {
  loading.value = true
  errorMessage.value = ''

  try {
    const [meRes, projRes] = await Promise.all([
      authAPI.me(),
      projectAPI.getMine(),
    ])
    currentUser.value = meRes?.data || meRes?.user || meRes
    project.value = projRes?.data || projRes || null

    if (project.value?._id) {
      try {
        const invRes = await invitationAPI.getByProject(project.value._id)
        const list = invRes?.data || invRes?.invitations || invRes
        projectInvitations.value = Array.isArray(list) ? list : []
      } catch (invErr) {
        console.warn('Could not load project invitations:', invErr)
        projectInvitations.value = []
      }
    }
  } catch (error) {
    errorMessage.value = error.message || t('cannotLoadProject')
  } finally {
    loading.value = false
  }
}

async function openEditDialog() {
  if (!project.value) return
  editError.value = ''
  editForm.projectNameTH = project.value.projectNameTH || ''
  editForm.projectNameEN = project.value.projectNameEN || ''
  editForm.projectType = project.value.projectType || 'individual'
  editForm.memberIds = projectMembers.value.map((m) => m.id)
  editForm.advisor = normalizeId(advisorDisplay.value?.person || project.value.advisor)
  editForm.coAdvisor = normalizeId(coAdvisorDisplay.value?.person || project.value.coAdvisor) || null
  editForm.committee = committeeMembers.value.map((c) => normalizeId(c)).filter(Boolean)
  editForm.description = project.value.description || ''
  editDialog.value = true

  try {
    const [studentsRes, staffRes] = await Promise.all([
      studentAPI.getAll(),
      studentAPI.getProjectStaff(),
    ])
    eligibleStudents.value = Array.isArray(studentsRes?.data)
      ? studentsRes.data
      : Array.isArray(studentsRes)
        ? studentsRes
        : []
    availableInstructors.value = Array.isArray(staffRes?.data)
      ? staffRes.data
      : Array.isArray(staffRes)
        ? staffRes
        : []
  } catch (err) {
    console.error('Failed to load edit options:', err)
  }
}

function handleEditProjectTypeChange(type) {
  if (type === 'individual') {
    editForm.memberIds = []
  }
}

async function saveProjectEdit() {
  if (!project.value?._id) return

  if (!editForm.projectNameTH.trim() && !editForm.projectNameEN.trim()) {
    editError.value = t('enterProjectName')
    return
  }

  if (!isStructureLocked.value) {
    if (editForm.projectType === 'group' && (editForm.memberIds.length < 1 || editForm.memberIds.length > 4)) {
      editError.value = t('groupMembersCountError')
      return
    }

    if (!editForm.advisor) {
      editError.value = isThai.value ? 'กรุณาเลือกอาจารย์ที่ปรึกษา' : 'Please select an advisor.'
      return
    }

    if (editForm.committee.length > 2) {
      editError.value = isThai.value ? 'เลือกกรรมการได้สูงสุด 2 ท่าน' : 'Maximum 2 committee members allowed.'
      return
    }
  }

  savingEdit.value = true
  editError.value = ''

  try {
    const payload = isStructureLocked.value
      ? {
          projectNameTH: editForm.projectNameTH.trim(),
          projectNameEN: editForm.projectNameEN.trim(),
          description: editForm.description.trim(),
        }
      : {
          projectNameTH: editForm.projectNameTH.trim(),
          projectNameEN: editForm.projectNameEN.trim(),
          projectType: editForm.projectType,
          members: editForm.projectType === 'group' ? editForm.memberIds : [],
          advisor: editForm.advisor,
          coAdvisor: editForm.coAdvisor || null,
          committee: editForm.committee,
          description: editForm.description.trim(),
        }

    const updated = await projectAPI.update(project.value._id, payload)
    project.value = updated?.data || updated
    editDialog.value = false
    await loadProject()
  } catch (error) {
    editError.value = error.message || t('saveProjectError')
  } finally {
    savingEdit.value = false
  }
}

onMounted(loadProject)
</script>

<style scoped>
.sp-page {
  min-height: 100vh;
  background: #f5f7fb;
  padding-bottom: 48px;
}

.sp-container {
  max-width: 1180px;
  margin: 0 auto;
  padding: 28px 20px;
}

.sp-state {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  min-height: 360px;
}

.sp-empty-card {
  border: 1px solid #e2e8f0;
  background: #ffffff;
  padding: 56px 24px;
  text-align: center;
}

.sp-empty-icon {
  width: 76px;
  height: 76px;
  margin: 0 auto 18px;
  border-radius: 20px;
  background: #eff6ff;
  display: flex;
  align-items: center;
  justify-content: center;
}

.sp-empty-card h2 {
  font-size: 22px;
  font-weight: 700;
  color: #1e293b;
  margin-bottom: 8px;
}

.sp-empty-card p {
  color: #64748b;
  margin-bottom: 24px;
}

.sp-hero {
  background: linear-gradient(135deg, #1e3a8a 0%, #2563eb 100%);
  color: #ffffff;
  border-radius: 20px;
  padding: 32px;
  margin-bottom: 24px;
  box-shadow: 0 12px 28px rgba(37, 99, 235, 0.16);
}

.sp-hero-badges {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  margin-bottom: 14px;
}

.sp-badge {
  display: inline-flex;
  align-items: center;
  padding: 5px 12px;
  border-radius: 999px;
  font-size: 12px;
  font-weight: 700;
  background: rgba(255, 255, 255, 0.16);
  color: #ffffff;
}

.sp-badge-course {
  background: #ffffff;
  color: #1e3a8a;
}

.sp-badge-status.status-approved,
.sp-badge-status.status-completed {
  background: #16a34a;
}

.sp-badge-status.status-rejected {
  background: #dc2626;
}

.sp-title-en {
  font-size: 26px;
  font-weight: 800;
  line-height: 1.3;
  margin-bottom: 6px;
}

.sp-title-th {
  font-size: 16px;
  opacity: 0.9;
  margin-bottom: 20px;
}

.sp-hero-actions {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 12px;
}

.sp-grid {
  display: grid;
  grid-template-columns: 1.6fr 1fr;
  gap: 20px;
}

.sp-main-col,
.sp-side-col {
  display: flex;
  flex-direction: column;
  gap: 20px;
}

.sp-card {
  border: 1px solid #e2e8f0;
  background: #ffffff;
}

.sp-card-header {
  display: flex;
  align-items: center;
  padding: 18px 22px;
}

.sp-card-header h3 {
  font-size: 17px;
  font-weight: 700;
  color: #0f172a;
}

.sp-card-body {
  padding: 22px;
}

.sp-label {
  display: block;
  font-size: 11px;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.5px;
  color: #64748b;
  margin-bottom: 4px;
}

.sp-description {
  color: #334155;
  line-height: 1.65;
  margin: 0;
  white-space: pre-line;
}

.sp-meta-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 16px;
}

.sp-meta-item strong {
  color: #0f172a;
  font-size: 14px;
}

.sp-member-row,
.sp-person-box {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 12px 14px;
  border: 1px solid #e2e8f0;
  border-radius: 12px;
  margin-bottom: 10px;
}

.sp-member-row:last-child,
.sp-person-box:last-child {
  margin-bottom: 0;
}

.sp-member-row.is-leader {
  background: #f8fafc;
  border-color: #cbd5e1;
}

.sp-avatar {
  width: 38px;
  height: 38px;
  border-radius: 50%;
  background: #e2e8f0;
  color: #334155;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}

.leader-avatar {
  background: #dbeafe;
  color: #1d4ed8;
}

.sp-member-info {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
}

.sp-member-info strong {
  font-size: 14px;
  color: #0f172a;
  word-break: break-word;
}

.sp-member-info span {
  font-size: 12.5px;
  color: #64748b;
  word-break: break-word;
}

.sp-committee-list {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

@media (max-width: 900px) {
  .sp-grid {
    grid-template-columns: 1fr;
  }
}

@media (max-width: 600px) {
  .sp-hero {
    padding: 22px;
  }

  .sp-title-en {
    font-size: 21px;
  }

  .sp-meta-grid {
    grid-template-columns: 1fr;
  }
}
</style>