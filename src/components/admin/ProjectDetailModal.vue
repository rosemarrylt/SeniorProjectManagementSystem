<template>
  <v-dialog v-model="internalShow" max-width="1120" scrollable transition="scale-transition">
    <v-card v-if="project" class="project-detail-dialog rounded-xl overflow-hidden">
      <div class="dialog-header">
        <div class="header-copy">
          <div class="d-flex flex-wrap align-center ga-2 mb-3">
            <v-chip color="indigo-lighten-5" size="small" variant="flat" class="year-chip">
              Academic Year: {{ project.academicYear || project.year || '-' }}
            </v-chip>
            <v-chip color="blue-lighten-5" size="small" variant="flat" class="text-blue-darken-3">
              Semester {{ project.semester || '-' }}
            </v-chip>
            <v-chip color="grey-lighten-3" size="small" variant="flat">
              {{ formatLabel(project.projectType) }}
            </v-chip>
          </div>
          <h2 class="project-title">{{ project.projectNameEN || project.title || 'Untitled Project' }}</h2>
          <p class="project-title-th">{{ project.projectNameTH || project.title_th || '' }}</p>
          <div class="header-meta">
            <span><v-icon size="16">mdi-progress-clock</v-icon>{{ formatLabel(project.currentPhase) }}</span>
            <span><v-icon size="16">mdi-circle-medium</v-icon>{{ formatLabel(project.status) }}</span>
          </div>
        </div>
        <v-btn icon="mdi-close" variant="tonal" color="grey" class="close-button" @click="closeModal" />
      </div>

      <v-divider />

      <v-card-text class="dialog-body">
        <v-alert
          v-if="project.structureLocked"
          type="warning"
          variant="tonal"
          border="start"
          class="mb-5"
          icon="mdi-lock"
        >
          <strong>Project structure locked</strong>
          <div>มีการบันทึกคะแนนแล้ว การเปลี่ยนสมาชิกและผู้ประเมินทำได้เฉพาะ Admin Override ที่มีเหตุผลและบันทึกประวัติ</div>
          <div v-if="project.structureLockedAt" class="text-caption mt-1">Locked: {{ new Date(project.structureLockedAt).toLocaleString() }}</div>
        </v-alert>
        <v-window v-model="viewIndex">
          <!-- TEAM / PROJECT DETAILS -->
          <v-window-item :value="0">
            <v-row>
              <v-col cols="12" md="7">
                <section class="content-section">
                  <div class="section-heading">
                    <v-icon color="#344AA5">mdi-account-group</v-icon>
                    <h3>Project Members</h3>
                    <v-chip size="small" color="indigo-lighten-5" class="text-indigo-darken-3">
                      {{ acceptedMembers.length }} Members
                    </v-chip>
                  </div>

                  <v-card
                    v-for="(member, index) in acceptedMembers"
                    :key="member.user?._id || member.user?.studentId || index"
                    variant="outlined"
                    class="member-card mb-3"
                  >
                    <div class="member-row">
                      <v-avatar color="#E8ECFA" size="54">
                        <span class="text-indigo-darken-3 font-weight-bold text-h6">
                          {{ initials(member.user) }}
                        </span>
                      </v-avatar>
                      <div class="member-info">
                        <div class="member-name">{{ personName(member.user) }}</div>
                        <div class="member-meta">
                          <span>Student ID: {{ member.user?.studentId || '-' }}</span>
                          <v-chip
                            size="x-small"
                            :color="member.role === 'leader' ? 'indigo-lighten-5' : 'grey-lighten-3'"
                            :class="member.role === 'leader' ? 'text-indigo-darken-3' : 'text-grey-darken-2'"
                          >
                            {{ member.role === 'leader' ? 'Project Leader' : 'Member' }}
                          </v-chip>
                        </div>
                        <div class="member-email">
                          <v-icon size="16">mdi-email-outline</v-icon>
                          {{ member.user?.email || '-' }}
                        </div>
                      </div>
                    </div>
                  </v-card>

                  <v-alert v-if="!acceptedMembers.length" type="info" variant="tonal">
                    No accepted project members are available.
                  </v-alert>
                </section>

                <section class="content-section overview-section">
                  <div class="section-heading">
                    <v-icon color="#344AA5">mdi-text-box-outline</v-icon>
                    <h3>Project Overview</h3>
                  </div>
                  <div class="overview-grid">
                    <div>
                      <span class="field-label">PROJECT TYPE</span>
                      <strong>{{ formatLabel(project.projectType) }}</strong>
                    </div>
                    <div>
                      <span class="field-label">ACADEMIC YEAR</span>
                      <strong>{{ project.academicYear || project.year || '-' }}</strong>
                    </div>
                    <div>
                      <span class="field-label">SEMESTER</span>
                      <strong>{{ project.semester || '-' }}</strong>
                    </div>
                    <div>
                      <span class="field-label">CURRENT PHASE</span>
                      <strong>{{ formatLabel(project.currentPhase) }}</strong>
                    </div>
                  </div>
                </section>
              </v-col>

              <v-col cols="12" md="5">
                <v-card class="staff-panel rounded-xl" flat>
                  <section class="staff-section">
                    <div class="section-heading">
                      <v-icon color="#344AA5">mdi-school-outline</v-icon>
                      <h3>Supervisors</h3>
                    </div>

                    <div class="staff-person">
                      <v-avatar color="orange-lighten-4" size="42">
                        <v-icon color="orange-darken-3">mdi-account-tie</v-icon>
                      </v-avatar>
                      <div class="staff-info">
                        <strong>{{ personName(project.advisor) }}</strong>
                        <span>Advisor</span>
                        <small>{{ project.advisor?.email || 'Not assigned' }}</small>
                      </div>
                    </div>

                    <div class="staff-person">
                      <v-avatar color="blue-lighten-5" size="42">
                        <v-icon color="blue-darken-2">mdi-account-tie-outline</v-icon>
                      </v-avatar>
                      <div class="staff-info">
                        <strong>{{ personName(project.coAdvisor) }}</strong>
                        <span>Co-Advisor</span>
                        <small>{{ project.coAdvisor?.email || 'Not assigned' }}</small>
                      </div>
                    </div>
                  </section>

                  <v-divider class="my-5" />

                  <section class="staff-section">
                    <div class="section-heading">
                      <v-icon color="#45515f">mdi-gavel</v-icon>
                      <h3>Committee</h3>
                    </div>

                    <div
                      v-for="(person, index) in project.committee || []"
                      :key="person?._id || index"
                      class="staff-person committee-person"
                    >
                      <v-avatar color="grey-lighten-3" size="36">
                        <v-icon color="grey-darken-1" size="19">mdi-account</v-icon>
                      </v-avatar>
                      <div class="staff-info">
                        <strong>{{ personName(person) }}</strong>
                        <span>Committee Member {{ index + 1 }}</span>
                        <small>{{ person?.email || '—' }}</small>
                      </div>
                    </div>

                    <div v-if="!project.committee?.length" class="empty-staff">
                      No committee assigned.
                    </div>
                  </section>

                  <v-divider class="my-5" />

                  <div class="panel-actions">
                    <v-btn
                      block
                      flat
                      color="purple-lighten-5"
                      class="text-purple-darken-3 text-none font-weight-bold"
                      prepend-icon="mdi-text-box-outline"
                      @click="showDescription = true"
                    >
                      View Project Description
                    </v-btn>
                    <v-btn
                      block
                      flat
                      color="green-lighten-5"
                      class="text-green-darken-3 text-none font-weight-bold"
                      prepend-icon="mdi-chart-box-outline"
                      @click="goToScore"
                    >
                      View Project Scores
                    </v-btn>
                  </div>
                </v-card>
              </v-col>
            </v-row>
          </v-window-item>

          <!-- PROJECT DESCRIPTION: same field used in the student workspace -->
          <v-window-item :value="1">
            <div class="description-view">
              <v-btn
                variant="text"
                color="purple-accent-4"
                class="text-none font-weight-bold mb-4"
                prepend-icon="mdi-chevron-left"
                @click="showDescription = false"
              >
                Back to Project Details
              </v-btn>
              <v-card variant="outlined" class="description-card rounded-xl">
                <h3>Project Description</h3>
                <p v-if="project.description">{{ project.description }}</p>
                <v-alert v-else type="info" variant="tonal" class="mt-4">
                  No project description has been provided.
                </v-alert>
              </v-card>
            </div>
          </v-window-item>
        </v-window>
      </v-card-text>
    </v-card>
  </v-dialog>
</template>

<script setup>
import { computed, ref, watch } from 'vue'
import { useRouter } from 'vue-router'

const props = defineProps({
  modelValue: { type: Boolean, default: false },
  project: { type: Object, default: null }
})
const emit = defineEmits(['update:modelValue'])
const router = useRouter()

const showDescription = ref(false)
const viewIndex = computed(() => showDescription.value ? 1 : 0)

const internalShow = computed({
  get: () => props.modelValue,
  set: value => emit('update:modelValue', value)
})

const acceptedMembers = computed(() =>
  (props.project?.members || []).filter(member =>
    member?.invitationStatus === 'accepted'
  )
)

function personName(person) {
  if (!person) return 'Not assigned'
  if (typeof person === 'string') return person
  const fullName = [person.firstName, person.lastName].filter(Boolean).join(' ').trim()
  return fullName || person.name || person.displayName || 'Not assigned'
}

function initials(person) {
  const name = personName(person)
  if (name === 'Not assigned') return '?'
  return name.split(/\s+/).slice(0, 2).map(part => part[0]).join('').toUpperCase()
}

function formatLabel(value) {
  if (!value) return 'Not specified'
  return String(value)
    .replace(/([A-Z])/g, ' $1')
    .replace(/[_-]/g, ' ')
    .replace(/\b\w/g, letter => letter.toUpperCase())
    .trim()
}

function closeModal() {
  internalShow.value = false
  setTimeout(() => { showDescription.value = false }, 250)
}

function goToScore() {
  if (!props.project) return
  const scoreProject = {
    ...props.project,
    title: props.project.projectNameEN || props.project.title,
    title_th: props.project.projectNameTH || props.project.title_th,
    year: props.project.academicYear || props.project.year
  }
  internalShow.value = false
  router.push({
    name: 'project-score',
    state: { project: JSON.parse(JSON.stringify(scoreProject)) }
  })
}

watch(() => props.project, () => {
  showDescription.value = false
})
</script>

<style scoped>
.project-detail-dialog {
  padding: 28px 30px 24px;
  background: #fff;
}
.dialog-header {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  gap: 20px;
  padding: 8px 8px 22px;
}
.header-copy { min-width: 0; }
.year-chip { color: #303f9f !important; }
.project-title {
  color: #202124;
  font-size: clamp(1.65rem, 3vw, 2.35rem);
  line-height: 1.18;
  font-weight: 850;
  letter-spacing: -.035em;
  margin: 0 0 8px;
}
.project-title-th {
  color: #777;
  font-size: 1rem;
  margin: 0 0 12px;
}
.header-meta {
  display: flex;
  flex-wrap: wrap;
  gap: 18px;
  color: #64748b;
  font-size: .86rem;
}
.header-meta span { display: inline-flex; align-items: center; gap: 5px; }
.close-button { flex-shrink: 0; }
.dialog-body { padding: 22px 8px 8px; }
.content-section { margin-bottom: 22px; }
.section-heading {
  display: flex;
  align-items: center;
  gap: 10px;
  margin-bottom: 16px;
  color: #344aa5;
}
.section-heading h3 {
  margin: 0;
  font-size: 1.12rem;
  font-weight: 750;
  color: #374151;
}
.member-card {
  border-color: #e0e4eb !important;
  border-radius: 12px !important;
}
.member-row {
  display: flex;
  align-items: center;
  gap: 18px;
  padding: 18px;
}
.member-info { min-width: 0; }
.member-name {
  font-size: 1.05rem;
  font-weight: 750;
  color: #262b35;
  overflow-wrap: anywhere;
}
.member-meta {
  display: flex;
  align-items: center;
  gap: 10px;
  margin-top: 4px;
  color: #78818f;
  font-size: .83rem;
  flex-wrap: wrap;
}
.member-email {
  display: flex;
  align-items: center;
  gap: 6px;
  margin-top: 9px;
  color: #667085;
  font-size: .85rem;
  overflow-wrap: anywhere;
}
.overview-section {
  border: 1px solid #e5e9f0;
  border-radius: 14px;
  padding: 18px;
}
.overview-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 18px;
}
.overview-grid > div { display: flex; flex-direction: column; gap: 5px; }
.field-label {
  color: #8993a4;
  font-size: .7rem;
  font-weight: 750;
  letter-spacing: .06em;
}
.overview-grid strong { color: #29364d; font-size: .94rem; }
.staff-panel {
  background: #f8f9fc;
  padding: 22px;
  height: 100%;
}
.staff-section .section-heading { margin-bottom: 18px; }
.staff-person {
  display: flex;
  align-items: flex-start;
  gap: 12px;
  margin: 0 0 18px;
}
.staff-info { min-width: 0; display: flex; flex-direction: column; gap: 3px; }
.staff-info strong {
  color: #303744;
  font-size: .92rem;
  line-height: 1.4;
  overflow-wrap: anywhere;
}
.staff-info span { color: #9299a5; font-size: .82rem; }
.staff-info small { color: #8a93a1; font-size: .76rem; overflow-wrap: anywhere; }
.committee-person { margin-bottom: 14px; }
.empty-staff { color: #8b95a4; font-size: .85rem; padding: 4px 0 10px; }
.panel-actions { display: flex; flex-direction: column; gap: 12px; }
.description-view { min-height: 430px; }
.description-card {
  min-height: 360px;
  padding: 30px;
  border-color: #e0e4eb !important;
}
.description-card h3 {
  margin: 0 0 18px;
  font-size: 1.35rem;
  font-weight: 750;
  color: #202b3d;
}
.description-card p {
  color: #435067;
  font-size: 1.05rem;
  line-height: 1.85;
  white-space: pre-line;
  margin: 0;
}
@media (max-width: 600px) {
  .project-detail-dialog { padding: 14px 12px; }
  .dialog-header { padding: 6px 4px 16px; }
  .dialog-body { padding: 16px 2px 4px; }
  .member-row { align-items: flex-start; padding: 14px; gap: 12px; }
  .overview-grid { grid-template-columns: 1fr 1fr; }
  .staff-panel { padding: 16px; }
}
</style>
