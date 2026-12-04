<template>
  <div class="dashboard-wrapper">
    <div class="bg-mesh">
      <div class="blob blob-1"></div>
      <div class="blob blob-2"></div>
      <div class="blob blob-3"></div>
    </div>

    <div class="container-content">
      <!-- Project Header -->
      <v-card class="top-card mb-5 pa-6" rounded="xl" elevation="0" border>
        <div class="d-flex justify-space-between align-start flex-wrap ga-3 mb-4">
          <div class="d-flex flex-wrap align-center ga-2">
            <span class="ay-badge course-badge">
              {{ projectCourseLabel }}
            </span>

            <span class="ay-badge">
              {{ t('academicYear') }}: {{ project.academicYear || '—' }}
            </span>

            <span class="ay-badge">
              {{ t('semester') }}: {{ projectSemester || '—' }}
            </span>
          </div>

          <div class="score-badge">
            <span class="lbl">{{ t('totalScore') }}</span>
            <span class="num">{{ totalScore }} / 100</span>
          </div>
        </div>

        <div class="proj-en">
          {{ project.projectNameEN || t('loadingProject') }}
        </div>

        <div class="proj-th">
          {{ project.projectNameTH || '' }}
        </div>
      </v-card>

      <!-- Loading -->
      <v-alert
        v-if="loading"
        type="info"
        variant="tonal"
        class="mb-4"
      >
        {{ t('loadingSubmissionData') }}
      </v-alert>

      <!-- Error -->
      <v-alert
        v-if="errorMessage"
        type="error"
        variant="tonal"
        closable
        class="mb-4"
      >
        {{ errorMessage }}
      </v-alert>

      <!-- Success -->
      <v-alert
        v-if="successMessage"
        type="success"
        variant="tonal"
        closable
        class="mb-4"
      >
        {{ successMessage }}
      </v-alert>

      <!-- Step 5 reminder popup -->
      <v-dialog
        v-model="step5ReminderOpen"
        max-width="560"
        persistent
        scrollable
      >
        <v-card class="step5-popup" rounded="xl">
          <div class="popup-top">
            <div class="popup-bell">
              <v-icon size="34" color="white">mdi-bell-ring</v-icon>
            </div>
            <v-btn
              icon="mdi-close"
              variant="text"
              size="small"
              color="#71809A"
              :aria-label="uiText.closeReminder"
              @click="step5ReminderOpen = false"
            />
          </div>

          <v-card-text class="popup-content">
            <div class="popup-kicker">SUBMISSION REMINDER</div>
            <h2>{{ uiText.step5Title }}</h2>
            <p class="popup-phase">Final Documentation</p>
            <p class="popup-description">
              {{ uiText.step5Desc }}
            </p>

            <div class="popup-note">
              <v-icon color="#2875D7" size="20">mdi-information-outline</v-icon>
              <span>
                {{ uiText.step5Note }}
              </span>
            </div>
          </v-card-text>

          <v-card-actions class="popup-actions">
            <v-btn
              variant="outlined"
              color="#71809A"
              rounded="lg"
              @click="step5ReminderOpen = false"
            >
              {{ uiText.later }}
            </v-btn>
            <v-btn
              color="#253B6E"
              rounded="lg"
              prepend-icon="mdi-file-upload-outline"
              @click="goToStep5"
            >
              {{ uiText.goToStep5 }}
            </v-btn>
          </v-card-actions>
        </v-card>
      </v-dialog>

      <!-- Stage Cards -->
      <div v-if="project._id" class="d-flex flex-column ga-3">
        <v-card
          v-for="(stage, i) in stages"
          :key="stage.phase"
          class="stage-card"
          :class="[stage.status, {
            'stage-locked': !isStageAccessible(i)
          }]"
          elevation="0"
          :style="{
            animationDelay: (i * 0.1 + 0.1) + 's',
            animation: 'slideUp 0.5s ease both',
            opacity: isStageAccessible(i) ? 1 : 0.65,
            pointerEvents: isStageAccessible(i) ? 'auto' : 'none'
          }"
        >
          <!-- Stage Header -->
          <div
            class="s-header d-flex justify-space-between align-center pa-5"
            :style="{
              cursor: isStageAccessible(i) ? 'pointer' : 'not-allowed'
            }"
            @click="isStageAccessible(i) && toggle(i)"
          >
            <div class="d-flex align-center ga-3">
              <div
                v-if="stage.status === 'success'"
                class="icon-base icon-ok"
              >
                <v-icon color="white" size="18">
                  mdi-check
                </v-icon>
              </div>

              <div
                v-else-if="stage.status === 'active'"
                class="icon-base icon-cur"
              >
                {{ i + 1 }}
              </div>

              <div v-else class="icon-base icon-wait">
                <v-icon
                  v-if="!isStageAccessible(i)"
                  size="16"
                  color="white"
                >
                  mdi-lock
                </v-icon>
                <span v-else>{{ i + 1 }}</span>
              </div>

              <div>
                <div class="stage-title-text">
                  {{ getStageTitle(stage) }}
                </div>

                <div v-if="stage.date" class="stage-date-text">
                  {{ stage.date }}
                </div>

                <div
                  v-if="!isStageAccessible(i)"
                  class="stage-lock-text"
                >
                  {{ t('waitingPreviousStage') }}
                </div>
              </div>
            </div>

            <div class="d-flex align-center ga-3">
              <span :class="stage.scoreClass">
                {{ stage.scoreLbl }}
              </span>

              <v-icon
                :style="{
                  transition: 'transform 0.3s',
                  transform: expandedIndex === i
                    ? 'rotate(180deg)'
                    : 'rotate(0deg)',
                  opacity: isStageAccessible(i) ? 1 : 0.5
                }"
                color="#94a3b8"
              >
                mdi-chevron-down
              </v-icon>
            </div>
          </div>

          <v-expand-transition>
            <div v-if="expandedIndex === i && isStageAccessible(i)">
              <v-divider />

              <div class="pa-5" style="background:#fafbff">

                <!-- Current PDF -->
                <div v-if="stage.file" class="file-row mb-4">
                  <div class="file-info d-flex align-center ga-2">
                    <div class="pdf-icon-badge">PDF</div>

                    <span class="file-name-text">
                      {{ stage.file.name }}
                    </span>

                    <span class="file-date-text">
                      ({{ stage.file.date }})
                    </span>
                  </div>

                  <v-btn
                    class="view-btn"
                    variant="text"
                    prepend-icon="mdi-eye"
                    density="compact"
                    :disabled="!stage.file.url"
                    @click="openFile(stage.file.url)"
                  >
                    {{ t('viewDocument') }}
                  </v-btn>
                </div>

                <!-- Current presentation link -->
                <div v-if="stage.presentationUrl" class="file-row mb-4">
                  <div class="file-info d-flex align-center ga-2">
                    <v-icon color="primary">mdi-presentation</v-icon>
                    <span class="file-name-text">{{ uiText.presentationSubmitted }}</span>
                  </div>
                  <v-btn
                    class="view-btn"
                    variant="text"
                    prepend-icon="mdi-open-in-new"
                    density="compact"
                    :href="stage.presentationUrl"
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    {{ uiText.openPresentation }}
                  </v-btn>
                </div>

                <!-- Progress 1 / Progress 2 / Progress 3: evaluation only -->
                <v-alert
                  v-if="['progress1', 'progress2', 'progress3'].includes(stage.phase)"
                  type="info"
                  variant="tonal"
                  class="mb-4"
                >
                  {{ uiText.progressEvalOnly }}
                </v-alert>

                <!-- Final Presentation: submit a shareable URL -->
                <div v-else-if="stage.phase === 'finalPresentation' && stage.status !== 'success'" class="pdf-upload-section mb-4">
                  <div class="section-label">
                    <v-icon size="18" color="primary" class="mr-1">mdi-link-variant</v-icon>
                    {{ uiText.finalPresentationLink }}
                  </div>
                  <v-text-field
                    v-model="presentationUrls[i]"
                    label="Canva / Google Slides / PowerPoint URL"
                    placeholder="https://www.canva.com/design/..."
                    prepend-inner-icon="mdi-link"
                    variant="outlined"
                    density="comfortable"
                    hide-details="auto"
                    class="mb-3"
                  />
                  <v-btn
                    class="complete-btn"
                    block
                    :loading="uploadingIndex === i"
                    :disabled="!presentationUrls[i]?.trim() || uploadingIndex !== null"
                    @click="submitPresentationLink(i)"
                  >
                    <v-icon size="16" class="mr-2">mdi-send</v-icon>
                    {{ stage.submissionId ? uiText.updatePresentationLink : uiText.submitPresentationLink }}
                  </v-btn>
                  <div class="upload-hint mt-2">{{ uiText.shareLinkHint }}</div>
                </div>

                <!-- PDF upload: Proposal and Final Documentation only -->
                <div v-else-if="['proposal', 'finalDocumentation'].includes(stage.phase) && stage.status !== 'success'" class="pdf-upload-section mb-4">
                  <div class="section-label">
                    <v-icon
                      size="18"
                      color="#ef4444"
                      class="mr-1"
                    >
                      mdi-file-pdf-box
                    </v-icon>

                    {{ stage.submissionId
                      ? t('uploadNewVersion')
                      : t('uploadSubmission') }}
                  </div>

                  <div class="pdf-upload-area">
                    <input
                      :id="'pdf-input-' + i"
                      type="file"
                      accept=".pdf,application/pdf"
                      class="pdf-file-input"
                      @change="handlePDFUpload(i, $event)"
                    />

                    <label
                      :for="'pdf-input-' + i"
                      class="pdf-upload-label"
                    >
                      <v-icon size="32" color="#ef4444">
                        mdi-cloud-upload-outline
                      </v-icon>

                      <span class="upload-text">
                        {{ t('clickSelectPDF') }}
                      </span>

                      <span class="upload-hint">
                        {{ t('pdfUpTo10MB') }}
                      </span>
                    </label>
                  </div>

                  <div
                    v-if="selectedFiles[i]"
                    class="upload-success"
                  >
                    <v-icon size="14" color="#22c55e">
                      mdi-check-circle
                    </v-icon>

                    <span>{{ selectedFiles[i].name }}</span>

                    <v-btn
                      size="x-small"
                      variant="text"
                      class="remove-pdf-btn"
                      @click="removePDFUpload(i)"
                    >
                      <v-icon size="14">mdi-close</v-icon>
                    </v-btn>
                  </div>

                  <v-btn
                    class="complete-btn mt-3"
                    block
                    :loading="uploadingIndex === i"
                    :disabled="!selectedFiles[i] || uploadingIndex !== null"
                    @click="submitPDF(i)"
                  >
                    <v-icon size="16" class="mr-2">
                      mdi-cloud-upload
                    </v-icon>

                    {{ stage.submissionId
                      ? t('submitNewVersion')
                      : t('submitPDF') }}
                  </v-btn>
                </div>

                <!-- Version History -->
                <div
                  v-if="stage.versions.length"
                  class="history-section mb-4"
                >
                  <div class="section-label mb-3">
                    <v-icon
                      size="18"
                      color="#4f46e5"
                      class="mr-1"
                    >
                      mdi-history
                    </v-icon>
                    {{ t('submissionVersionHistory') }}
                  </div>

                  <v-card
                    v-for="version in stage.versions"
                    :key="version._id || version.version"
                    class="version-card pa-3 mb-2"
                    elevation="0"
                  >
                    <div class="d-flex justify-space-between align-center">
                      <div>
                        <div class="version-title">
                          Version {{ version.version }}
                          <span
                            v-if="version.version === stage.currentVersion"
                            class="current-label"
                          >
                            {{ t('current') }}
                          </span>
                        </div>

                        <div class="version-description">
                          {{ version.title }}
                        </div>

                        <div class="version-date">
                          {{ formatDateTime(version.submittedAt) }}
                        </div>
                      </div>

                      <v-btn
                        v-if="version.presentationUrl"
                        icon="mdi-open-in-new"
                        size="small"
                        variant="tonal"
                        color="primary"
                        :href="version.presentationUrl"
                        target="_blank"
                        rel="noopener noreferrer"
                        :title="uiText.openPresentation"
                      />
                      <v-btn
                        v-if="version.file?.fileUrl"
                        icon="mdi-eye"
                        size="small"
                        variant="tonal"
                        color="primary"
                        @click="openFile(version.file.fileUrl)"
                        :title="t('viewDocument') + ' ' + version.file.fileName"
                      />
                    </div>

                    <v-divider class="my-2" />

                    <div class="d-flex justify-space-between align-center">
                      <span class="version-status">
                        {{ getVersionStatus(stage, version) }}
                      </span>

                      <span
                        v-if="version.review?.reviewedAt"
                        class="version-date"
                      >
                        {{ t('reviewed') }}:
                        {{ formatDateTime(version.review.reviewedAt) }}
                      </span>
                    </div>

                    <div
                      v-if="version.review?.feedback"
                      class="feedback-text mt-2"
                    >
                      <strong>{{ t('advisorFeedback') }}:</strong>
                      {{ version.review.feedback }}
                    </div>
                  </v-card>
                </div>

                <!-- Empty State -->
                <div
                  v-if="stage.isEmpty && !stage.versions.length && !['progress1', 'progress2', 'progress3'].includes(stage.phase)"
                  class="empty-box mb-4"
                >
                  {{ t('noDocumentsSubmitted') }}
                </div>

                <!-- Latest Feedback -->
                <v-card
                  v-for="(fb, fi) in stage.feedback"
                  :key="fi"
                  class="fb-card pa-4"
                  elevation="0"
                >
                  <div class="d-flex justify-space-between align-center mb-1">
                    <span class="fb-lbl">
                      {{ fb.roleLabel ? `${fb.roleLabel}: ` : '' }}{{ fb.evaluator }}
                    </span>

                    <span class="fb-score">
                      {{ fb.score }}
                    </span>
                  </div>

                  <p v-if="fb.txt" class="fb-txt ma-0">
                    {{ fb.txt }}
                  </p>

                  <p v-else class="fb-pend ma-0">
                    {{ uiText.evalSubmittedNoFeedback }}
                  </p>
                </v-card>

              </div>
            </div>
          </v-expand-transition>
        </v-card>
      </div>

      <v-alert
        v-else-if="!loading && !errorMessage"
        type="info"
        variant="tonal"
        class="mb-4"
      >
        {{ t('inviteeProjectMissing') }}
      </v-alert>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted, watch, nextTick } from 'vue'
import { getProjectPhases, PHASE_LABELS } from '../../utils/projectPhases.js'
import { t, languageState } from '@/plugins/i18n'
import { projectAPI, authAPI, API_BASE_URL, API_ORIGIN, openProtectedFile } from '@/services/api'

// ==========================================
// CONFIGURATION
// ==========================================

const API_URL = API_BASE_URL

// ==========================================
// BILINGUAL UI DICTIONARY (SYNCED WITH i18n)
// ==========================================

const isThai = computed(() => languageState.locale === 'th')

const projectSemester = computed(() => {
  return project.value?.semester || project.value?.academicTerm?.semester || ''
})

const projectCourseLabel = computed(() => {
  const phases = getProjectPhases(project.value)
  const rawStage = String(
    project.value?.projectStage ||
    project.value?.course ||
    project.value?.part ||
    project.value?.academicTerm?.part ||
    ''
  ).toLowerCase()

  const isPart2 =
    phases.includes('progress3') ||
    !phases.includes('proposal') ||
    rawStage.includes('2') ||
    rawStage.includes('part2')

  if (isPart2) {
    return isThai.value ? 'โครงงานพิเศษ 2 (Senior Project 2)' : 'Senior Project 2'
  }
  return isThai.value ? 'โครงงานพิเศษ 1 (Senior Project 1)' : 'Senior Project 1'
})

const uiText = computed(() => isThai.value
  ? {
      closeReminder: 'ปิดการแจ้งเตือน',
      step5Title: 'อย่าลืมส่งขั้นตอนที่ 5!',
      step5Desc: 'คุณส่ง Final Presentation (ขั้นตอนที่ 4) เรียบร้อยแล้ว ตอนนี้ระบบปลดล็อกขั้นตอนที่ 5 ให้คุณส่งเอกสารฉบับสมบูรณ์ได้ทันที',
      step5Note: 'ไม่ต้องรออาจารย์หรือกรรมการให้คะแนนขั้นตอนที่ 4 ก็สามารถส่ง Final Documentation ได้เลย',
      later: 'ไว้ทีหลัง',
      goToStep5: 'ไปส่งขั้นตอนที่ 5',
      presentationSubmitted: 'ส่งลิงก์นำเสนอแล้ว',
      openPresentation: 'เปิดลิงก์นำเสนอ',
      progressEvalOnly: 'ขั้นตอนนี้สำหรับการประเมินโดยอาจารย์ที่ปรึกษา ไม่ต้องอัปโหลดไฟล์ PDF หรือเอกสารเพิ่มเติม',
      finalPresentationLink: 'ลิงก์นำเสนอผลงานฉบับสมบูรณ์ (Final Presentation)',
      updatePresentationLink: 'อัปเดตลิงก์นำเสนอ',
      submitPresentationLink: 'ส่งลิงก์นำเสนอ',
      shareLinkHint: 'ตั้งค่าการแชร์เป็น Anyone with the link can view เพื่อให้กรรมการเปิดดูได้',
      evalCompleted: 'ประเมินเสร็จสิ้น',
      evalInProgress: 'กำลังดำเนินการประเมิน',
      evalSubmittedNoFeedback: 'บันทึกคะแนนประเมินแล้ว — ไม่มีข้อเสนอแนะเพิ่มเติม',
      pointsUnit: 'คะแนน',
      invalidServerResponse: 'เซิร์ฟเวอร์ส่งข้อมูลกลับมาไม่ถูกต้อง',
      pleaseRelogin: 'กรุณาเข้าสู่ระบบใหม่อีกครั้ง',
      userNotFoundRelogin: 'ไม่พบข้อมูลบัญชีผู้ใช้ กรุณาเข้าสู่ระบบใหม่',
      invalidUrl: 'กรุณากรอก URL ที่ถูกต้อง (ขึ้นต้นด้วย http:// หรือ https://)',
      missingUserOrProject: 'ไม่พบข้อมูลผู้ใช้หรือโครงงาน กรุณาเข้าสู่ระบบใหม่',
      submitLinkFailed: 'ไม่สามารถส่งลิงก์นำเสนอได้',
      submitStep4Success: 'ส่งขั้นตอนที่ 4 เรียบร้อยแล้ว! ขั้นตอนที่ 5 (Final Documentation) ปลดล็อกแล้ว อย่าลืมอัปโหลดเอกสารฉบับสมบูรณ์'
    }
  : {
      closeReminder: 'Close reminder',
      step5Title: 'Don’t forget to submit Step 5!',
      step5Desc: 'You have submitted your Final Presentation (Step 4). Step 5 is now unlocked so you can upload your final documentation immediately.',
      step5Note: 'You do not need to wait for your advisor or committee to grade Step 4 before submitting Final Documentation.',
      later: 'Later',
      goToStep5: 'Go to Step 5',
      presentationSubmitted: 'Presentation link submitted',
      openPresentation: 'Open Presentation',
      progressEvalOnly: 'This phase is for Advisor evaluation. No PDF or document upload is required.',
      finalPresentationLink: 'Final Presentation Link',
      updatePresentationLink: 'Update Presentation Link',
      submitPresentationLink: 'Submit Presentation Link',
      shareLinkHint: 'Set link sharing to "Anyone with the link can view" so the committee can access it.',
      evalCompleted: 'Evaluation completed',
      evalInProgress: 'Evaluation in progress',
      evalSubmittedNoFeedback: 'Evaluation submitted — no feedback',
      pointsUnit: 'Points',
      invalidServerResponse: 'Server returned an invalid response.',
      pleaseRelogin: 'Please log in again.',
      userNotFoundRelogin: 'User account not found. Please log in again.',
      invalidUrl: 'Please enter a valid URL starting with http:// or https://',
      missingUserOrProject: 'User or project information not found. Please log in again.',
      submitLinkFailed: 'Unable to submit presentation link.',
      submitStep4Success: 'Step 4 submitted! Step 5 (Final Documentation) is now unlocked. Remember to upload your final documentation.'
    }
)

// ==========================================
// STATE
// ==========================================

const project = ref({})
const currentUser = ref(null)
const submissions = ref([])

const loading = ref(false)
const errorMessage = ref('')
const successMessage = ref('')

const expandedIndex = ref(null)
const selectedFiles = ref({})
const presentationUrls = ref({})
const uploadingIndex = ref(null)

// ==========================================
// STAGE DATA
// ==========================================

const stages = ref([
  {
    titleKey: 'stageProposalEvaluation',
    phase: 'proposal',
    status: 'active',
    date: '',
    scoreLbl: '',
    scoreClass: 'score-cur',
    file: null,
    presentationUrl: '',
    feedback: [],
    versions: [],
    currentVersion: 0,
    submissionId: null,
    isEmpty: true,
    phaseScore: 0
  },
  {
    titleKey: 'stageProgress1',
    phase: 'progress1',
    status: 'pending',
    date: '',
    scoreLbl: `- / 20 ${uiText.value.pointsUnit}`,
    scoreClass: 'score-wait',
    file: null,
    presentationUrl: '',
    feedback: [],
    versions: [],
    currentVersion: 0,
    submissionId: null,
    isEmpty: true,
    phaseScore: 0
  },
  {
    titleKey: 'stageProgress2',
    phase: 'progress2',
    status: 'pending',
    date: '',
    scoreLbl: `- / 20 ${uiText.value.pointsUnit}`,
    scoreClass: 'score-wait',
    file: null,
    presentationUrl: '',
    feedback: [],
    versions: [],
    currentVersion: 0,
    submissionId: null,
    isEmpty: true,
    phaseScore: 0
  },
  {
    titleKey: 'stageFinalPresentation',
    phase: 'finalPresentation',
    status: 'pending',
    date: '',
    scoreLbl: `- / 20 ${uiText.value.pointsUnit}`,
    scoreClass: 'score-wait',
    file: null,
    presentationUrl: '',
    feedback: [],
    versions: [],
    currentVersion: 0,
    submissionId: null,
    isEmpty: true,
    phaseScore: 0
  },
  {
    titleKey: 'stageFinalDocumentation',
    phase: 'finalDocumentation',
    status: 'pending',
    date: '',
    scoreLbl: `- / 20 ${uiText.value.pointsUnit}`,
    scoreClass: 'score-wait',
    file: null,
    presentationUrl: '',
    feedback: [],
    versions: [],
    currentVersion: 0,
    submissionId: null,
    isEmpty: true,
    phaseScore: 0
  }
])

function getStageTitle(stage) {
  const translated = t(stage.titleKey)
  const fallbackLabels = {
    proposal: 'Proposal Evaluation (20%)',
    progress1: 'Progress 1 (20%)',
    progress2: 'Progress 2 (20%)',
    progress3: 'Progress 3 (20%)',
    finalPresentation: 'Final Presentation (20%)',
    finalDocumentation: 'Final Documentation (20%)',
  }

  if (!translated || translated === stage.titleKey) {
    return fallbackLabels[stage.phase] || `${PHASE_LABELS[stage.phase] || stage.phase} (20%)`
  }

  return translated.includes('20%') ? translated : `${translated} (20%)`
}

const createEmptyStage = (phase, index) => {
  const titleKeys = {
    proposal: 'stageProposalEvaluation',
    progress1: 'stageProgress1',
    progress2: 'stageProgress2',
    progress3: 'stageProgress3',
    finalPresentation: 'stageFinalPresentation',
    finalDocumentation: 'stageFinalDocumentation',
  }

  return {
    titleKey: titleKeys[phase] || phase,
    phase,
    status: index === 0 ? 'active' : 'pending',
    date: '',
    scoreLbl: `- / 20 ${uiText.value.pointsUnit}`,
    scoreClass: index === 0 ? 'score-cur' : 'score-wait',
    file: null,
    presentationUrl: '',
    feedback: [],
    versions: [],
    currentVersion: 0,
    submissionId: null,
    isEmpty: true,
    phaseScore: 0,
  }
}

const configureStagesForProject = (projectData) => {
  const projectPhases = getProjectPhases(projectData)
  stages.value = projectPhases.map((phase, index) =>
    createEmptyStage(phase, index)
  )
}

const totalScore = computed(() => {
  return stages.value.reduce(
    (total, stage) => total + (Number(stage.phaseScore) || 0),
    0
  )
})

const isStep4Submitted = computed(() =>
  submissions.value.some(item => item.phase === 'finalPresentation')
)

const isStep5Submitted = computed(() =>
  submissions.value.some(item => item.phase === 'finalDocumentation')
)

const step5ReminderOpen = ref(false)

watch(
  [isStep4Submitted, isStep5Submitted],
  ([step4Submitted, step5Submitted]) => {
    if (step4Submitted && !step5Submitted) {
      step5ReminderOpen.value = true
    } else {
      step5ReminderOpen.value = false
    }
  }
)

watch(isThai, () => {
  if (submissions.value.length || project.value?._id) {
    updateStages()
  }
})

const goToStep5 = () => {
  step5ReminderOpen.value = false
  const step5Index = stages.value.findIndex(
    stage => stage.phase === 'finalDocumentation'
  )
  if (step5Index !== -1) {
    expandedIndex.value = step5Index
    nextTick(() => {
      document.querySelectorAll('.stage-card')[step5Index]?.scrollIntoView({
        behavior: 'smooth',
        block: 'center'
      })
    })
  }
}

// ==========================================
// HELPER FUNCTIONS
// ==========================================

const openFile = async (url) => {
  try {
    await openProtectedFile(url)
  } catch (error) {
    window.alert(error.message || 'Unable to open the file.')
  }
}

const getFileUrl = (url) => {
  if (!url) return ''

  if (url.startsWith('http')) {
    return url
  }

  return `${API_ORIGIN}${url.startsWith('/') ? '' : '/'}${url}`
}

const formatDateTime = (date) => {
  if (!date) return ''

  return new Date(date).toLocaleString('en-GB', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  })
}

const formatStatus = (status) => {
  const labels = {
    pending: t('pendingReview'),
    revision_requested: t('revisionRequested'),
    approved: t('statusApproved'),
    rejected: t('statusRejected')
  }

  return labels[status] || status || t('pendingReview')
}

const getVersionStatus = (stage, version) => {
  if (Number(version.version) === Number(stage.currentVersion)) {
    if (stage.status === 'success') return uiText.value.evalCompleted
    if ((version.evaluations || []).length > 0) return uiText.value.evalInProgress
  }
  return formatStatus(version.review?.status)
}

// ==========================================
// LOAD PROJECT AND SUBMISSIONS
// ==========================================

const readResponse = async (response) => {
  const text = await response.text()
  if (!text) return {}
  try {
    return JSON.parse(text)
  } catch {
    throw new Error(uiText.value.invalidServerResponse)
  }
}

const getPayload = (result) => result?.data ?? result

const loadData = async () => {
  loading.value = true
  errorMessage.value = ''
  successMessage.value = ''

  try {
    const token = localStorage.getItem('auth_token')
    if (!token) throw new Error(uiText.value.pleaseRelogin)

    const [projectResult, userResult] = await Promise.all([
      projectAPI.getMine(),
      authAPI.me()
    ])

    const myProject = getPayload(projectResult)
    const userPayload = getPayload(userResult)
    currentUser.value = userPayload?.user || userPayload?.student || userPayload

    if (!myProject?._id) {
      project.value = {}
      submissions.value = []
      stages.value.forEach((stage) => {
        stage.status = 'pending'
        stage.file = null
        stage.presentationUrl = ''
        stage.feedback = []
        stage.versions = []
        stage.submissionId = null
        stage.isEmpty = true
      })
      return
    }

    project.value = myProject
    configureStagesForProject(myProject)

    const submissionResponse = await fetch(
      `${API_URL}/submissions/project/${encodeURIComponent(myProject._id)}`,
      { headers: { Authorization: `Bearer ${token}` } }
    )
    const submissionResult = await readResponse(submissionResponse)

    if (!submissionResponse.ok) {
      throw new Error(submissionResult.message || t('cannotLoadSubmissions'))
    }

    const submissionData = getPayload(submissionResult)
    submissions.value = Array.isArray(submissionData)
      ? submissionData
      : Array.isArray(submissionData?.submissions)
        ? submissionData.submissions
        : []

    updateStages()
  } catch (error) {
    console.error('Load data error:', error)
    errorMessage.value = error.message || t('cannotLoadProject')
  } finally {
    loading.value = false
  }
}

// ==========================================
// UPDATE STAGES FROM BACKEND
// ==========================================

const updateStages = () => {
  stages.value.forEach((stage) => {
    const submission = submissions.value.find(
      item => item.phase === stage.phase
    )

    if (!submission) {
      stage.status = 'pending'
      stage.scoreLbl = `- / 20 ${uiText.value.pointsUnit}`
      stage.scoreClass = 'score-wait'
      stage.file = null
      stage.presentationUrl = ''
      stage.feedback = []
      stage.versions = []
      stage.currentVersion = 0
      stage.submissionId = null
      stage.isEmpty = true
      stage.date = ''
      stage.phaseScore = 0
      return
    }

    stage.submissionId = submission._id
    stage.currentVersion = submission.currentVersion
    stage.versions = [...(submission.versions || [])].sort(
      (a, b) => b.version - a.version
    )

    const currentVersion = submission.versions?.find(
      item => item.version === submission.currentVersion
    )

    if (!currentVersion) {
      stage.isEmpty = true
      stage.phaseScore = 0
      stage.feedback = []
      return
    }

    if (currentVersion.file?.fileUrl) {
      stage.file = {
        name: currentVersion.file.fileName,
        url: getFileUrl(currentVersion.file.fileUrl),
        date: new Date(
          currentVersion.submittedAt
        ).toLocaleDateString('en-GB')
      }
    } else {
      stage.file = null
    }

    stage.presentationUrl = currentVersion.presentationUrl || ''
    if (stage.phase === 'finalPresentation' && stage.presentationUrl) {
      presentationUrls.value[stages.value.indexOf(stage)] = stage.presentationUrl
    }

    stage.isEmpty = !stage.file && !stage.presentationUrl

    const reviewStatus =
      currentVersion.review?.status || submission.status || 'pending'

    const evaluations = Array.isArray(currentVersion.evaluations)
      ? currentVersion.evaluations
      : []

    const sharedAdvisorEvaluation = evaluations
      .filter(evaluation => evaluation.evaluatorRole === 'advisor')
      .sort((a, b) => new Date(b.evaluatedAt || 0) - new Date(a.evaluatedAt || 0))[0]
    const committeeScore = evaluations
      .filter(evaluation => evaluation.evaluatorRole === 'committee')
      .reduce((sum, evaluation) => sum + (Number(evaluation.score) || 0), 0)
    stage.phaseScore = committeeScore + (Number(sharedAdvisorEvaluation?.score) || 0)

    const phaseMaxScore = 20
    const hasEvaluation = evaluations.length > 0

    const getId = (person) => String(
      typeof person === 'object' ? person?._id : person || ''
    )

    // เช็กเฉพาะ Advisor หลัก และ Committee (ไม่รวม Co-Advisor)
    const advisorIds = [project.value?.advisor]
      .map(getId)
      .filter(Boolean)
    const advisorEvaluated = evaluations.some(item =>
      advisorIds.includes(getId(item.evaluator)) && item.evaluatorRole === 'advisor'
    )
    const committeeList = (project.value?.committee || []).map(getId).filter(Boolean)
    const requiredEvaluatorIds = []

    if (['proposal', 'finalPresentation'].includes(stage.phase)) {
      requiredEvaluatorIds.push(...committeeList)
    }

    const evaluatedIds = new Set(
      evaluations.map(item => getId(item.evaluator)).filter(Boolean)
    )

    const allEvaluated =
      advisorIds.length > 0 &&
      advisorEvaluated &&
      requiredEvaluatorIds.every(id => evaluatedIds.has(id))

    stage.status = allEvaluated || reviewStatus === 'approved'
      ? 'success'
      : 'active'

    stage.scoreClass = hasEvaluation ? 'score-ok' : 'score-cur'
    stage.scoreLbl = hasEvaluation
      ? `${stage.phaseScore} / ${phaseMaxScore} ${uiText.value.pointsUnit}`
      : formatStatus(reviewStatus)

    stage.date = currentVersion.submittedAt
      ? new Date(currentVersion.submittedAt).toLocaleDateString('en-GB')
      : ''

    stage.feedback = evaluations.map((evaluation) => {
      const evaluator = evaluation.evaluator
      const evaluatorId = getId(evaluator)
      const emailPrefix = evaluator && typeof evaluator === 'object' && evaluator.email
        ? String(evaluator.email).trim().split('@')[0]
        : ''
      const fullName = evaluator && typeof evaluator === 'object'
        ? `${evaluator.firstName || ''} ${evaluator.lastName || ''}`.trim()
        : ''
      const evaluatorName = emailPrefix || fullName

      let roleLabel = ''
      if (evaluation.evaluatorRole === 'advisor') {
        roleLabel = isThai.value ? 'อาจารย์ที่ปรึกษา' : 'Advisor'
      } else if (evaluation.evaluatorRole === 'committee') {
        const committeeIndex = committeeList.indexOf(evaluatorId)
        const num = committeeIndex !== -1 ? ` ${committeeIndex + 1}` : ''
        roleLabel = isThai.value ? `กรรมการ${num}` : `Committee${num}`
      }

      return {
        roleLabel,
        evaluator: evaluatorName || '-',
        txt: evaluation.feedback || '',
        score: `${Number(evaluation.score) || 0} / ${Number(evaluation.maxScore) || 0}`
      }
    })

    if (!stage.feedback.length && currentVersion.review?.feedback) {
      stage.feedback.push({
        roleLabel: isThai.value ? 'อาจารย์ที่ปรึกษา' : 'Advisor',
        evaluator: '-',
        txt: currentVersion.review.feedback,
        score: formatStatus(reviewStatus)
      })
    }
  })
}

// ==========================================
// PDF UPLOAD
// ==========================================

const handlePDFUpload = (index, event) => {
  const file = event.target.files?.[0]

  if (!file) return

  if (
    file.type !== 'application/pdf' ||
    !file.name.toLowerCase().endsWith('.pdf')
  ) {
    errorMessage.value = t('errorSelectPDF')
    event.target.value = ''
    return
  }

  if (file.size > 10 * 1024 * 1024) {
    errorMessage.value = t('errorPDFSize')
    event.target.value = ''
    return
  }

  errorMessage.value = ''
  successMessage.value = ''

  selectedFiles.value[index] = file
}

const removePDFUpload = (index) => {
  selectedFiles.value[index] = null
}

// ==========================================
// SUBMIT PDF TO BACKEND
// ==========================================

const submitPDF = async (index) => {
  const file = selectedFiles.value[index]
  if (!file) {
    errorMessage.value = t('errorSelectFile')
    return
  }

  if (!project.value?._id) {
    errorMessage.value = t('cannotLoadProject')
    return
  }

  const studentId = currentUser.value?._id || currentUser.value?.id
  if (!studentId) {
    errorMessage.value = uiText.value.userNotFoundRelogin
    return
  }

  const token = localStorage.getItem('auth_token')
  if (!token) {
    errorMessage.value = uiText.value.pleaseRelogin
    return
  }

  const stage = stages.value[index]
  uploadingIndex.value = index
  errorMessage.value = ''
  successMessage.value = ''

  try {
    const formData = new FormData()
    formData.append('title', file.name.replace(/\.pdf$/i, ''))
    formData.append('description', 'Student submission')
    formData.append('submittedBy', studentId)
    formData.append('file', file)

    const existingSubmission = submissions.value.find(
      item => item.phase === stage.phase
    )

    const url = existingSubmission
      ? `${API_URL}/submissions/${existingSubmission._id}/versions`
      : `${API_URL}/submissions`

    if (!existingSubmission) {
      formData.append('projectId', project.value._id)
      formData.append('phase', stage.phase)
    }

    const response = await fetch(url, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
      body: formData
    })
    const result = await readResponse(response)

    if (!response.ok) {
      throw new Error(result.message || t('uploadFailed'))
    }

    successMessage.value = result.message || t('uploadSucceeded')
    selectedFiles.value[index] = null
    await loadData()
  } catch (error) {
    console.error('Upload PDF error:', error)
    errorMessage.value = error.message || t('uploadFailed')
  } finally {
    uploadingIndex.value = null
  }
}

// ==========================================
// SUBMIT FINAL PRESENTATION LINK
// ==========================================
const submitPresentationLink = async (index) => {
  const presentationUrl = String(presentationUrls.value[index] || '').trim()
  if (!/^https?:\/\//i.test(presentationUrl)) {
    errorMessage.value = uiText.value.invalidUrl
    return
  }
  const studentId = currentUser.value?._id || currentUser.value?.id
  const token = localStorage.getItem('auth_token')
  if (!studentId || !token || !project.value?._id) {
    errorMessage.value = uiText.value.missingUserOrProject
    return
  }
  uploadingIndex.value = index
  errorMessage.value = ''
  successMessage.value = ''
  try {
    const response = await fetch(`${API_URL}/submissions`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        projectId: project.value._id,
        phase: 'finalPresentation',
        title: 'Final Presentation',
        description: 'Final presentation shared link',
        submittedBy: studentId,
        presentationUrl
      })
    })
    const result = await readResponse(response)
    if (!response.ok) throw new Error(result.message || uiText.value.submitLinkFailed)
    await loadData()
    successMessage.value = uiText.value.submitStep4Success
  } catch (error) {
    errorMessage.value = error.message || uiText.value.submitLinkFailed
  } finally {
    uploadingIndex.value = null
  }
}

// ==========================================
// STAGE INTERACTION
// ==========================================

const isStageAccessible = (index) => {
  if (index === 0) return true

  if (index === 4) return isStep4Submitted.value

  return stages.value[index - 1].status === 'success'
}

const toggle = (index) => {
  expandedIndex.value =
    expandedIndex.value === index ? -1 : index
}

// ==========================================
// INITIAL LOAD
// ==========================================

onMounted(() => {
  loadData()
})
</script>

<style scoped>
@import url('https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700;800&display=swap');

.dashboard-wrapper {
  position: relative;
  min-height: 100vh;
  background: #f4f5ff;
  font-family: 'Plus Jakarta Sans', sans-serif !important;
  padding: 40px 24px 80px;
  overflow-x: hidden;
}

.container-content {
  position: relative;
  z-index: 1;
  max-width: 860px;
  margin: 0 auto;
}

.bg-mesh {
  position: fixed;
  inset: 0;
  z-index: 0;
  pointer-events: none;
}

.blob {
  position: absolute;
  border-radius: 50%;
  filter: blur(90px);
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
}

.blob-3 {
  width: 300px;
  height: 300px;
  background: radial-gradient(circle, #bbf7d0, #86efac);
  top: 30%;
  left: 20%;
}

@keyframes blobFloat {
  0% { transform: translate(0, 0) scale(1); }
  100% { transform: translate(20px, -20px) scale(1.05); }
}

/* Header */

.top-card {
  animation: slideDown 0.5s ease both;
  background: rgba(255, 255, 255, 0.8) !important;
  backdrop-filter: blur(10px);
}

.ay-badge {
  font-size: 12px;
  font-weight: 700;
  color: #4f46e5;
  background: #eef2ff;
  padding: 5px 14px;
  border-radius: 50px;
}

.course-badge {
  background: linear-gradient(135deg, #4f46e5, #6366f1);
  color: #ffffff;
}

.score-badge {
  background: linear-gradient(135deg, #4f46e5, #7c3aed);
  color: white;
  padding: 10px 20px;
  border-radius: 12px;
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  animation: pulse 2.5s ease-in-out infinite;
}

.score-badge .lbl {
  font-size: 11px;
  opacity: 0.85;
  font-weight: 600;
}

.score-badge .num {
  font-size: 22px;
  font-weight: 800;
}

.proj-en {
  font-size: 24px;
  font-weight: 800;
  color: #1e293b;
  margin-top: 8px;
}

.proj-th {
  font-size: 16px;
  color: #64748b;
  font-weight: 500;
}

/* Stage Cards */

.stage-card {
  border-radius: 14px !important;
  background: rgba(255, 255, 255, 0.9) !important;
  backdrop-filter: blur(5px);
  margin-bottom: 12px;
  transition: all 0.3s ease;
}

.stage-card:not(.stage-locked):hover {
  box-shadow: 0 6px 24px rgba(79,70,229,0.1) !important;
  transform: translateY(-1px);
}

.stage-card.success {
  border: 1.5px solid #22c55e !important;
}

.stage-card.active {
  border: 1.5px solid #4f46e5 !important;
}

.stage-card.stage-locked {
  border: 1.5px dashed #cbd5e1 !important;
}

.s-header {
  transition: all 0.2s ease;
}

.icon-base {
  width: 34px;
  height: 34px;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  font-weight: 800;
  font-size: 14px;
  flex-shrink: 0;
}

.icon-ok {
  background: #22c55e;
}

.icon-cur {
  background: #eef2ff;
  color: #4f46e5;
  border: 2px solid #4f46e5;
  animation: ringPulse 2s ease-in-out infinite;
}

.icon-wait {
  background: #cbd5e1;
  color: white;
}

.stage-title-text {
  font-size: 15px;
  font-weight: 700;
  color: #1e293b;
}

.stage-date-text {
  font-size: 12px;
  color: #94a3b8;
  margin-top: 2px;
}

.stage-lock-text {
  font-size: 12px;
  color: #f59e0b;
  margin-top: 2px;
  font-weight: 600;
}

.score-ok {
  color: #4f46e5;
  font-weight: 800;
}

.score-cur {
  color: #f59e0b;
  font-weight: 800;
}

.score-wait {
  color: #94a3b8;
  font-weight: 800;
}

/* File Row */

.file-row {
  display: flex;
  justify-content: space-between;
  align-items: center;
  background: white;
  border: 1px solid #eef2ff;
  padding: 10px 14px;
  border-radius: 10px;
}

.pdf-icon-badge {
  font-size: 9px;
  font-weight: 800;
  color: white;
  background: #ef4444;
  padding: 2px 5px;
  border-radius: 4px;
}

.file-name-text {
  font-size: 13px;
  font-weight: 600;
  color: #1e293b;
  overflow-wrap: anywhere;
}

.file-date-text {
  font-size: 12px;
  color: #94a3b8;
}

.view-btn {
  font-size: 12px !important;
  font-weight: 700 !important;
  color: #4f46e5 !important;
  text-transform: none !important;
}

/* Upload */

.pdf-upload-section {
  background: white;
  border: 1px solid #fee2e2;
  border-radius: 10px;
  padding: 12px;
}

.pdf-upload-area {
  position: relative;
  margin-top: 8px;
}

.pdf-file-input {
  display: none;
}

.pdf-upload-label {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 32px 16px;
  border: 2px dashed #fecaca;
  border-radius: 10px;
  background: #fef2f2;
  cursor: pointer;
  transition: all 0.2s ease;
}

.pdf-upload-label:hover {
  border-color: #ef4444;
  background: #fff5f5;
}

.upload-text {
  font-size: 14px;
  font-weight: 600;
  color: #1e293b;
  margin-top: 8px;
}

.upload-hint {
  font-size: 12px;
  color: #94a3b8;
  margin-top: 4px;
}

.upload-success {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 13px;
  color: #22c55e;
  font-weight: 600;
  margin-top: 8px;
  padding: 8px 12px;
  background: #f0fdf4;
  border: 1px solid #bbf7d0;
  border-radius: 8px;
}

.remove-pdf-btn {
  margin-left: auto;
  padding: 0 !important;
  min-width: auto !important;
}

/* Version History */

.history-section {
  background: #f8faff;
  border: 1px solid #e0e7ff;
  border-radius: 10px;
  padding: 12px;
}

.version-card {
  border: 1px solid #e8ecf8 !important;
  border-radius: 9px !important;
  background: white !important;
}

.version-title {
  color: #1e293b;
  font-size: 13px;
  font-weight: 800;
}

.current-label {
  color: #4f46e5;
  background: #eef2ff;
  padding: 2px 7px;
  border-radius: 20px;
  font-size: 10px;
  margin-left: 5px;
}

.version-description {
  color: #475569;
  font-size: 12px;
  margin-top: 4px;
}

.version-date {
  color: #94a3b8;
  font-size: 11px;
  margin-top: 3px;
}

.version-status {
  color: #4f46e5;
  font-size: 11px;
  font-weight: 800;
}

.feedback-text {
  background: #f8faff;
  color: #475569;
  border-radius: 7px;
  padding: 9px;
  font-size: 12px;
}

/* Empty State */

.empty-box {
  background: #eff6ff;
  border: 1.5px dashed #93c5fd;
  color: #1e40af;
  padding: 14px;
  border-radius: 10px;
  text-align: center;
  font-size: 13px;
  font-weight: 600;
}

/* Feedback Cards */

.fb-card {
  border-radius: 10px !important;
  border: 1px solid #eef2ff !important;
  margin-bottom: 8px;
}

.fb-lbl {
  font-size: 12px;
  font-weight: 800;
  color: #1e3a5f;
}

.fb-score {
  font-size: 12px;
  font-weight: 700;
  color: #475569;
  background: #f1f5f9;
  padding: 2px 8px;
  border-radius: 6px;
}

.fb-txt {
  font-size: 13px;
  color: #475569;
  font-style: italic;
}

.fb-pend {
  font-size: 13px;
  color: #f59e0b;
  font-weight: 700;
}

/* Buttons */

.complete-btn {
  background: linear-gradient(135deg, #4f46e5, #7c3aed) !important;
  color: white !important;
  font-weight: 700 !important;
  text-transform: none !important;
  font-size: 12px !important;
  letter-spacing: 0.3px !important;
  transition: all 0.3s ease !important;
}

.complete-btn:hover {
  transform: translateY(-2px);
  box-shadow: 0 8px 20px rgba(79, 70, 229, 0.3) !important;
}

/* Section Label */

.section-label {
  font-size: 12px;
  font-weight: 700;
  color: #1e293b;
  display: flex;
  align-items: center;
  text-transform: uppercase;
  letter-spacing: 0.5px;
}

/* Animations */

@keyframes slideDown {
  from {
    opacity: 0;
    transform: translateY(-16px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}

@keyframes slideUp {
  from {
    opacity: 0;
    transform: translateY(20px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}

@keyframes pulse {
  0%, 100% {
    box-shadow: 0 0 0 0 rgba(79, 70, 229, 0.2);
  }
  50% {
    box-shadow: 0 0 0 10px rgba(79, 70, 229, 0);
  }
}

@keyframes ringPulse {
  0%, 100% {
    box-shadow: 0 0 0 0 rgba(79, 70, 229, 0.3);
  }
  50% {
    box-shadow: 0 0 0 5px rgba(79, 70, 229, 0);
  }
}

/* Responsive */

@media (max-width: 640px) {
  .dashboard-wrapper {
    padding: 24px 12px 60px;
  }

  .container-content {
    max-width: 100%;
  }

  .proj-en {
    font-size: 20px;
    line-height: 1.35;
    overflow-wrap: anywhere;
  }

  .stage-card {
    margin-bottom: 10px;
  }

  .file-row {
    flex-wrap: wrap;
    align-items: flex-start;
    gap: 8px;
    padding: 10px 12px;
  }

  .file-info {
    width: 100%;
    min-width: 0;
    flex-wrap: wrap;
    row-gap: 5px;
  }

  .file-name-text {
    min-width: 0;
    max-width: calc(100% - 38px);
    overflow-wrap: anywhere;
    word-break: break-word;
  }

  .file-date-text {
    flex-basis: 100%;
    margin-left: 29px;
    font-size: 11px;
  }

  .view-btn {
    align-self: flex-end;
    margin-left: auto;
    min-height: 36px;
  }

  .s-header {
    padding: 14px !important;
    gap: 8px;
  }

  .s-header > .d-flex:last-child {
    gap: 6px !important;
    flex-shrink: 0;
  }

  .stage-title-text {
    font-size: 13px;
    line-height: 1.45;
  }

  .score-ok,
  .score-cur,
  .score-wait {
    font-size: 12px;
    text-align: right;
  }

  .top-card {
    padding: 18px !important;
  }

  .score-badge {
    padding: 8px 12px;
  }

  .score-badge .num {
    font-size: 19px;
  }
}

/* Step 5 reminder popup */
.step5-popup {
  overflow: hidden;
  border: 1px solid #e1e9f7;
  box-shadow: 0 24px 70px rgba(24, 43, 83, 0.24) !important;
}

.popup-top {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  padding: 22px 22px 0;
}

.popup-bell {
  display: grid;
  width: 66px;
  height: 66px;
  place-items: center;
  border-radius: 20px;
  background: linear-gradient(135deg, #3e69c8, #7650ec);
  box-shadow: 0 8px 20px rgba(79, 96, 220, 0.25);
}

.popup-content {
  padding: 18px 26px 12px !important;
}

.popup-kicker {
  margin-bottom: 8px;
  color: #557ce0;
  font-size: 10px;
  font-weight: 800;
  letter-spacing: 1.6px;
}

.popup-content h2 {
  margin: 0;
  color: #253b6e;
  font-size: 27px;
  font-weight: 850;
  line-height: 1.25;
}

.popup-phase {
  margin: 8px 0 14px;
  color: #7650e8;
  font-size: 15px;
  font-weight: 800;
}

.popup-description {
  margin: 0;
  color: #63738e;
  font-size: 13px;
  line-height: 1.8;
}

.popup-note {
  display: flex;
  align-items: flex-start;
  gap: 10px;
  margin-top: 18px;
  padding: 13px 14px;
  border: 1px solid #dce9fb;
  border-radius: 11px;
  background: #f2f7ff;
  color: #496486;
  font-size: 11px;
  line-height: 1.7;
}

.popup-note .v-icon {
  flex-shrink: 0;
  margin-top: 1px;
}

.popup-actions {
  justify-content: flex-end;
  gap: 8px;
  padding: 12px 22px 22px !important;
}

@media (max-width: 600px) {
  .popup-content {
    padding: 16px 20px 10px !important;
  }

  .popup-content h2 {
    font-size: 23px;
  }

  .popup-actions {
    flex-wrap: wrap;
    padding: 10px 20px 20px !important;
  }

  .popup-actions .v-btn {
    flex: 1 1 auto;
  }
}
</style>