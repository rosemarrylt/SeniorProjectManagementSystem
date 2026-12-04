<template>
  <v-container fluid class="settings-page pa-4 pa-md-7">
    <!-- Animated Background (Matching Admin Workspace) -->
    <div class="bg-mesh" aria-hidden="true">
      <div class="blob blob-1"></div>
      <div class="blob blob-2"></div>
      <div class="blob blob-3"></div>
      <div class="blob blob-4"></div>
    </div>

    <div class="page-inner">
      <!-- Page Heading -->
      <div class="page-heading d-flex align-center ga-4 mb-6">
        <div class="heading-icon">
          <v-icon icon="mdi-calendar-clock" size="26" />
        </div>
        <div>
          <h1 class="page-title">Academic Term</h1>
          <p class="page-subtitle">Configure senior projects and final submission deadlines for each academic year and semester.</p>
        </div>
      </div>

      <!-- Alerts -->
      <v-alert v-if="termError" type="error" variant="tonal" rounded="lg" closable class="mb-4" @click:close="termError = ''">
        {{ termError }}
      </v-alert>
      <v-alert v-if="termSuccess" type="success" variant="tonal" rounded="lg" closable class="mb-4" @click:close="termSuccess = ''">
        {{ termSuccess }}
      </v-alert>

      <!-- Academic Term Configuration Card -->
      <v-card rounded="xl" elevation="0" class="settings-card mb-6">
        <div class="pa-5 pa-md-7">
          <div class="d-flex flex-wrap align-center justify-space-between ga-2 mb-5">
            <div>
              <div class="text-h6 font-weight-bold text-blue-grey-darken-4">
                {{ isEditing ? 'Edit Academic Term Deadline' : 'Add Academic Term Settings' }}
              </div>
              <div class="text-body-2 text-medium-emphasis">
                {{
                  isEditing
                    ? 'Update the final submission deadline for this configured term. Project assignment is locked once created.'
                    : 'Set one final project submission deadline and senior project for each academic year and semester.'
                }}
              </div>
            </div>

            <v-chip
              v-if="isEditing"
              color="primary"
              variant="tonal"
              size="small"
              class="font-weight-bold"
              prepend-icon="mdi-pencil"
            >
              Editing {{ termForm.academicYear }} - Semester {{ termForm.semester }}
            </v-chip>
          </div>

          <!-- แจ้งเตือนเมื่อเลือกปี/เทอมที่มีในตารางแล้วในโหมดสร้างใหม่ -->
          <v-alert
            v-if="!isEditing && existingTerm"
            type="info"
            variant="tonal"
            density="compact"
            rounded="lg"
            class="mb-4"
          >
            <div class="d-flex flex-wrap align-center justify-space-between ga-2">
              <span>
                <strong>{{ termForm.academicYear }} - Semester {{ termForm.semester }}</strong> is already configured ({{ existingTerm.projectPart === 'part2' ? 'Senior Project 2' : 'Senior Project 1' }}).
              </span>
              <v-btn
                size="x-small"
                color="primary"
                variant="flat"
                rounded="md"
                @click="editTerm(existingTerm)"
              >
                Edit Deadline
              </v-btn>
            </div>
          </v-alert>

          <v-row>
            <v-col cols="12" sm="6" md="3">
              <v-select
                v-model="termForm.academicYear"
                :items="academicYearOptions"
                label="Academic Year"
                variant="outlined"
                density="comfortable"
                rounded="lg"
                :disabled="isEditing"
              />
            </v-col>

            <v-col cols="12" sm="6" md="3">
              <v-select
                v-model="termForm.semester"
                :items="semesterOptions"
                label="Semester"
                variant="outlined"
                density="comfortable"
                rounded="lg"
                :disabled="isEditing"
              />
            </v-col>

            <v-col cols="12" sm="6" md="3">
              <v-select
                v-model="termForm.projectPart"
                :items="availableProjectPartOptions"
                item-title="title"
                item-value="value"
                item-props="props"
                label="Project"
                variant="outlined"
                density="comfortable"
                rounded="lg"
                :disabled="isEditing || Boolean(existingTerm)"
              />
            </v-col>

            <v-col cols="12" sm="6" md="3">
              <v-text-field
                v-model="termForm.deadlineDate"
                type="date"
                label="Final Submission Deadline"
                variant="outlined"
                density="comfortable"
                rounded="lg"
                :min="`${termForm.academicYear}-01-01`"
                :disabled="!isEditing && Boolean(existingTerm)"
              />
            </v-col>
          </v-row>

          <div class="d-flex flex-column flex-md-row align-md-center justify-space-between ga-3 mt-3">
            <div class="text-caption text-medium-emphasis flex-grow-1">
              Each academic year pairs one Senior Project 1 term and one Senior Project 2 term. Senior Project assignments cannot be duplicated within the same academic year.
            </div>
            <div class="d-flex align-center justify-end ga-2 flex-shrink-0">
              <v-btn
                v-if="isEditing"
                variant="outlined"
                color="blue-grey"
                rounded="lg"
                class="btn-cancel"
                @click="cancelEdit"
              >
                Cancel
              </v-btn>
              <v-btn
                color="#1565c0"
                class="btn-save text-white"
                rounded="lg"
                elevation="0"
                prepend-icon="mdi-content-save-outline"
                :loading="termSaving"
                :disabled="!termForm.deadlineDate || (!isEditing && Boolean(existingTerm))"
                @click="saveTerm"
              >
                {{ isEditing ? 'Update Deadline' : 'Save Term Settings' }}
              </v-btn>
            </div>
          </div>
        </div>
      </v-card>

      <!-- Saved Academic Terms Table Card -->
      <v-card rounded="xl" elevation="0" class="settings-card">
        <div class="pa-5 pa-md-7">
          <div class="d-flex flex-wrap align-center justify-space-between ga-3 mb-4">
            <div>
              <div class="text-h6 font-weight-bold text-blue-grey-darken-4">Saved Academic Terms</div>
              <div class="text-body-2 text-medium-emphasis">Previously configured academic terms and deadlines.</div>
            </div>
            <v-btn
              class="btn-refresh"
              variant="flat"
              rounded="lg"
              prepend-icon="mdi-refresh"
              :loading="termLoading"
              @click="loadTerms"
            >
              Refresh
            </v-btn>
          </div>

          <v-data-table
            :headers="termHeaders"
            :items="terms"
            :loading="termLoading"
            item-value="_id"
            :items-per-page="10"
            class="terms-table"
            hover
          >
            <template #item.academicYear="{ item }">
              <span class="font-weight-bold text-blue-grey-darken-4">{{ item.academicYear }}</span>
            </template>

            <template #item.semester="{ item }">
              <span class="semester-pill">Semester {{ item.semester }}</span>
            </template>

            <template #item.projectPart="{ item }">
              <v-chip
                size="small"
                :color="item.projectPart === 'part2' ? 'purple' : item.projectPart === 'part1' ? 'primary' : 'default'"
                variant="tonal"
                class="font-weight-semibold"
              >
                {{ item.projectPart === 'part2' ? 'Senior Project 2' : item.projectPart === 'part1' ? 'Senior Project 1' : 'Not configured' }}
              </v-chip>
            </template>

            <template #item.deadlineDate="{ item }">
              <span class="font-weight-medium text-blue-grey-darken-3">{{ formatDate(item.deadlineDate) }}</span>
            </template>

            <template #item.actions="{ item }">
              <v-btn
                size="small"
                variant="tonal"
                color="primary"
                rounded="lg"
                prepend-icon="mdi-pencil-outline"
                @click="editTerm(item)"
              >
                Edit
              </v-btn>
            </template>

            <template #no-data>
              <div class="pa-8 text-center text-medium-emphasis">
                No academic term deadlines have been saved yet.
              </div>
            </template>
          </v-data-table>
        </div>
      </v-card>
    </div>
  </v-container>
</template>

<script setup>
import { computed, onMounted, reactive, ref, watch } from 'vue'
import { academicTermAPI } from '@/services/api'

const currentYear = new Date().getFullYear()
const academicYearOptions = Array.from({ length: 7 }, (_, index) => currentYear - 2 + index)
const semesterOptions = [1, 2].map(value => ({ title: `Semester ${value}`, value }))

const termForm = reactive({
  academicYear: currentYear,
  semester: 1,
  projectPart: 'part1',
  deadlineDate: '',
})

const terms = ref([])
const termLoading = ref(false)
const termSaving = ref(false)
const termError = ref('')
const termSuccess = ref('')
const isEditing = ref(false)

const termHeaders = [
  { title: 'Academic Year', key: 'academicYear', width: '160px' },
  { title: 'Semester', key: 'semester', width: '160px' },
  { title: 'Project', key: 'projectPart', width: '220px' },
  { title: 'Final Submission Deadline', key: 'deadlineDate' },
  { title: 'Actions', key: 'actions', sortable: false, align: 'end', width: '130px' },
]

// ตรวจสอบว่าปี + เทอมที่เลือก มีอยู่ในตารางแล้วหรือยัง
const existingTerm = computed(() =>
  terms.value.find(
    item => Number(item.academicYear) === Number(termForm.academicYear)
      && Number(item.semester) === Number(termForm.semester)
  ) || null
)

// ตรวจสอบอีกเทอมในปีเดียวกัน เพื่อดูว่าใช้ Project Part ไหนไปแล้ว
const siblingTermInYear = computed(() =>
  terms.value.find(
    item => Number(item.academicYear) === Number(termForm.academicYear)
      && Number(item.semester) !== Number(termForm.semester)
  ) || null
)

// ปิดตัวเลือก Senior Project ที่อีกเทอมในปีเดียวกันใช้ไปแล้ว
const availableProjectPartOptions = computed(() => {
  const usedPart = siblingTermInYear.value?.projectPart
  return [
    {
      title: usedPart === 'part1' ? 'Senior Project 1 (Already used in other semester)' : 'Senior Project 1',
      value: 'part1',
      props: { disabled: !isEditing.value && usedPart === 'part1' },
    },
    {
      title: usedPart === 'part2' ? 'Senior Project 2 (Already used in other semester)' : 'Senior Project 2',
      value: 'part2',
      props: { disabled: !isEditing.value && usedPart === 'part2' },
    },
  ]
})

// เมื่อเปลี่ยนปีการศึกษาในโหมดสร้างใหม่ ให้ช่วยเลือกเทอมและ Project Part ที่ยังว่างให้อัตโนมัติ
watch(() => termForm.academicYear, (newYear) => {
  if (isEditing.value) return
  const yearTerms = terms.value.filter(t => Number(t.academicYear) === Number(newYear))
  if (yearTerms.length === 1) {
    const existing = yearTerms[0]
    termForm.semester = Number(existing.semester) === 1 ? 2 : 1
    termForm.projectPart = existing.projectPart === 'part1' ? 'part2' : 'part1'
    termForm.deadlineDate = ''
  } else if (yearTerms.length === 0) {
    termForm.semester = 1
    termForm.projectPart = 'part1'
    termForm.deadlineDate = ''
  }
})

// เมื่อเปลี่ยนเทอมในปีเดียวกัน ให้สลับ Project Part ไม่ให้ชนกับอีกเทอมอัตโนมัติ
watch(() => termForm.semester, () => {
  if (isEditing.value || existingTerm.value) return
  const siblingPart = siblingTermInYear.value?.projectPart
  if (siblingPart === 'part1') termForm.projectPart = 'part2'
  else if (siblingPart === 'part2') termForm.projectPart = 'part1'
})

async function loadTerms() {
  termLoading.value = true
  termError.value = ''
  try {
    const result = await academicTermAPI.getAll()
    terms.value = result.terms || []
  } catch (error) {
    termError.value = error.message || 'Unable to load academic terms.'
  } finally {
    termLoading.value = false
  }
}

function dateInputValue(value) {
  if (!value) return ''
  return String(value).slice(0, 10)
}

function formatDate(value) {
  const date = dateInputValue(value)
  if (!date) return '—'
  const [year, month, day] = date.split('-').map(Number)
  return new Intl.DateTimeFormat('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  }).format(new Date(year, month - 1, day))
}

function editTerm(item) {
  isEditing.value = true
  termError.value = ''
  termSuccess.value = ''
  termForm.academicYear = Number(item.academicYear)
  termForm.semester = Number(item.semester)
  termForm.projectPart = item.projectPart || 'part1'
  termForm.deadlineDate = dateInputValue(item.deadlineDate)
  window.scrollTo({ top: 0, behavior: 'smooth' })
}

function cancelEdit() {
  isEditing.value = false
  termError.value = ''
  termForm.academicYear = currentYear
  termForm.semester = 1
  termForm.projectPart = 'part1'
  termForm.deadlineDate = ''
}

async function saveTerm() {
  if (!termForm.deadlineDate) {
    termError.value = 'Please select a final submission deadline.'
    return
  }
  termSaving.value = true
  termError.value = ''
  termSuccess.value = ''
  try {
    await academicTermAPI.save({
      academicYear: Number(termForm.academicYear),
      semester: Number(termForm.semester),
      projectPart: termForm.projectPart,
      deadlineDate: termForm.deadlineDate,
    })
    termSuccess.value = `Academic term ${isEditing.value ? 'updated' : 'saved'} for ${termForm.academicYear}, Semester ${termForm.semester}.`
    isEditing.value = false
    termForm.deadlineDate = ''
    await loadTerms()
  } catch (error) {
    termError.value = error.message || 'Unable to save term settings.'
  } finally {
    termSaving.value = false
  }
}

onMounted(() => {
  loadTerms()
})
</script>

<style scoped>
.settings-page {
  position: relative;
  min-height: 100vh;
  overflow: hidden;
  background: #f8f8ff;
  color: #1e293b;
}

.bg-mesh {
  position: fixed;
  inset: 0;
  z-index: 0;
  pointer-events: none;
  overflow: hidden;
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
  66% { transform: translate(-15px, 15px) scale(0.97); }
  100% { transform: translate(10px, -10px) scale(1.02); }
}

.page-inner {
  position: relative;
  z-index: 1;
  max-width: 1280px;
  margin: 0 auto;
}

.heading-icon {
  width: 52px;
  height: 52px;
  border-radius: 14px;
  display: grid;
  place-items: center;
  color: #1565c0;
  background: #dbeafe;
  flex-shrink: 0;
}

.page-title {
  margin: 0;
  color: #0f254b;
  font-size: clamp(1.5rem, 2.5vw, 1.95rem);
  line-height: 1.2;
  font-weight: 800;
  letter-spacing: -0.025em;
}

.page-subtitle {
  margin: 4px 0 0;
  color: #64748b;
  font-size: 0.92rem;
}

.settings-card {
  background: rgba(255, 255, 255, 0.9) !important;
  backdrop-filter: blur(14px);
  -webkit-backdrop-filter: blur(14px);
  border: 1px solid rgba(255, 255, 255, 0.95) !important;
  box-shadow: 0 4px 24px rgba(79, 70, 229, 0.06) !important;
  overflow: hidden;
}

.btn-save {
  height: 42px;
  padding: 0 20px;
  text-transform: none;
  font-weight: 600;
  font-size: 0.88rem;
  letter-spacing: 0;
}

.btn-cancel {
  height: 42px;
  padding: 0 16px;
  text-transform: none;
  font-weight: 600;
  font-size: 0.88rem;
  letter-spacing: 0;
}

.btn-refresh {
  height: 38px;
  padding: 0 16px;
  background: #eff6ff !important;
  border: 1px solid #bfdbfe !important;
  color: #1565c0 !important;
  text-transform: none;
  font-weight: 600;
  font-size: 0.85rem;
  letter-spacing: 0;
}

.terms-table {
  background: transparent !important;
}

.terms-table :deep(th) {
  background: rgba(244, 247, 252, 0.95) !important;
  color: #0f254b !important;
  font-size: 0.82rem !important;
  font-weight: 700 !important;
  border-bottom: 1px solid #e2e8f0 !important;
  white-space: nowrap;
}

.terms-table :deep(td) {
  color: #1e293b;
  font-size: 0.86rem;
  height: 54px !important;
  border-bottom: 1px solid #f1f5f9 !important;
}

.semester-pill {
  display: inline-block;
  padding: 4px 12px;
  border-radius: 999px;
  background: #eef2ff;
  color: #4338ca;
  font-size: 0.78rem;
  font-weight: 600;
}
</style>