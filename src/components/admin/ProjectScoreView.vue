<template>
  <v-container fluid class="score-page pa-4 pa-md-8">
    <div class="score-bg" aria-hidden="true">
      <span class="blob b1" />
      <span class="blob b2" />
      <span class="blob b3" />
      <span class="blob b4" />
    </div>

    <div class="score-content">
      <v-btn
        variant="text"
        color="blue-darken-3"
        prepend-icon="mdi-arrow-left"
        class="mb-4 font-weight-bold"
        @click="$router.back()"
      >
        Back to Projects
      </v-btn>

      <v-alert v-if="error" type="error" variant="tonal" closable class="mb-4" @click:close="error = ''">
        {{ error }}
      </v-alert>

      <!-- Project Header -->
      <v-card v-if="project" class="score-header pa-5 pa-md-7 mb-5" elevation="0">
        <div class="d-flex flex-wrap align-start justify-space-between ga-4">
          <div>
            <div class="d-flex flex-wrap ga-2 mb-3">
              <v-chip color="blue-lighten-5" class="text-blue-darken-3 font-weight-bold">
                Academic Year {{ project.academicYear || project.year || '—' }}
              </v-chip>
              <v-chip color="indigo-lighten-5" class="text-indigo-darken-3 font-weight-bold">
                Semester {{ project.semester || '—' }}
              </v-chip>
              <v-chip color="green-lighten-5" class="text-green-darken-3 font-weight-bold">
                {{ majorLabel(project.major) }}
              </v-chip>
            </div>
            <h1 class="text-h5 font-weight-bold text-blue-grey-darken-4">
              {{ project.projectNameEN || project.title || 'Project Scores' }}
            </h1>
            <p v-if="project.projectNameTH || project.title_th" class="text-body-2 text-medium-emphasis mt-1">
              {{ project.projectNameTH || project.title_th }}
            </p>
            <p class="text-caption text-medium-emphasis mt-2">
              {{ project.projectType === 'individual' ? 'Individual Project' : 'Group Project' }}
            </p>
          </div>

          <div class="total-score text-center">
            <div class="text-caption text-medium-emphasis font-weight-bold">Total Score</div>
            <div class="text-h4 font-weight-black text-blue-darken-3">{{ totalScore }} / 100</div>
            <div class="text-caption text-medium-emphasis">
              {{ evaluatedPhaseCount ? `${Math.max(0, 100 - totalScore)} points remaining` : 'No evaluation yet' }}
            </div>
          </div>
        </div>
      </v-card>

      <!-- Loading -->
      <div v-if="loading" class="text-center py-12">
        <v-progress-circular indeterminate color="blue" />
        <div class="text-caption mt-3">Loading evaluation records &amp; submissions...</div>
      </div>

      <!-- Evaluation Phases -->
      <template v-else>
        <div class="d-flex flex-wrap align-center justify-space-between ga-2 mb-3">
          <div>
            <h2 class="text-h6 font-weight-bold text-blue-grey-darken-4">Evaluation &amp; Submissions by Phase</h2>
            <p class="text-caption text-medium-emphasis">
              View scores, feedback, presentation links, and submitted PDF documents for each stage.
            </p>
          </div>
          <v-chip variant="tonal" color="blue" class="font-weight-bold">
            {{ evaluatedPhaseCount }} / {{ sections.length }} evaluated phases
          </v-chip>
        </div>

        <v-card v-for="(section, index) in sections" :key="section.key" class="phase-card mb-3" elevation="0">
          <button class="phase-heading" type="button" @click="section.open = !section.open">
            <div class="d-flex align-center ga-3">
              <v-avatar
                :color="section.evaluations.length ? 'green-lighten-5' : section.hasSubmission ? 'blue-lighten-5' : 'grey-lighten-3'"
                size="38"
              >
                <v-icon
                  :color="section.evaluations.length ? 'green-darken-2' : section.hasSubmission ? 'blue-darken-2' : 'grey'"
                >
                  {{ section.evaluations.length ? 'mdi-check' : section.hasSubmission ? 'mdi-file-document-outline' : 'mdi-clock-outline' }}
                </v-icon>
              </v-avatar>

              <div class="text-left">
                <div class="d-flex flex-wrap align-center ga-2">
                  <span class="font-weight-bold text-blue-grey-darken-4">{{ index + 1 }}. {{ section.label }}</span>
                  <v-chip
                    v-if="section.latestFile"
                    size="x-small"
                    color="red-lighten-5"
                    class="text-red-darken-2 font-weight-bold"
                  >
                    PDF Attached
                  </v-chip>
                  <v-chip
                    v-if="section.latestPresentationUrl"
                    size="x-small"
                    color="indigo-lighten-5"
                    class="text-indigo-darken-2 font-weight-bold"
                  >
                    Slides Link
                  </v-chip>
                </div>

                <div class="text-caption text-medium-emphasis mt-1">
                  {{ section.submission
                    ? `Latest update: ${formatDate(section.latestVersion?.submittedAt || section.submission.updatedAt || section.submission.createdAt)}`
                    : 'No submission record' }}
                </div>
              </div>
            </div>

            <div class="d-flex align-center ga-3">
              <div class="text-right">
                <div class="font-weight-bold" :class="section.evaluations.length ? 'text-blue-darken-3' : 'text-medium-emphasis'">
                  {{ section.scoreLabel }}
                </div>
                <div class="text-caption text-medium-emphasis">{{ section.evaluations.length }} evaluation(s)</div>
              </div>
              <v-icon>{{ section.open ? 'mdi-chevron-up' : 'mdi-chevron-down' }}</v-icon>
            </div>
          </button>

          <v-expand-transition>
            <div v-if="section.open">
              <v-divider />
              <div class="pa-4 pa-md-5">
                <!-- Student Submission Attachment (PDF / Presentation Link) -->
                <div v-if="section.latestFile || section.latestPresentationUrl" class="mb-4">
                  <div class="text-caption font-weight-bold text-uppercase text-medium-emphasis mb-2">
                    Submitted Materials (Version {{ section.submission?.currentVersion || 1 }})
                  </div>

                  <!-- PDF File Card -->
                  <div v-if="section.latestFile" class="attachment-box pdf-box mb-2">
                    <div class="d-flex align-center ga-3 min-w-0">
                      <div class="file-badge pdf-badge">PDF</div>
                      <div class="min-w-0">
                        <div class="font-weight-bold text-body-2 text-blue-grey-darken-4 text-truncate">
                          {{ section.latestFile.fileName || `${section.label}.pdf` }}
                        </div>
                        <div class="text-caption text-medium-emphasis">
                          Submitted on {{ formatDateTime(section.latestVersion?.submittedAt) }}
                        </div>
                      </div>
                    </div>

                    <div class="d-flex align-center ga-2 flex-shrink-0">
                      <v-btn
                        color="red-darken-1"
                        variant="flat"
                        size="small"
                        rounded="lg"
                        prepend-icon="mdi-file-pdf-box"
                        :loading="openingFileKey === `${section.key}-latest`"
                        @click="openPdfDocument(section.latestFile.fileUrl, `${section.key}-latest`)"
                      >
                        View PDF
                      </v-btn>
                    </div>
                  </div>

                  <!-- Presentation Slides Link Card -->
                  <div v-if="section.latestPresentationUrl" class="attachment-box slide-box mb-2">
                    <div class="d-flex align-center ga-3 min-w-0">
                      <div class="file-badge slide-badge">
                        <v-icon size="18" color="white">mdi-presentation</v-icon>
                      </div>
                      <div class="min-w-0">
                        <div class="font-weight-bold text-body-2 text-blue-grey-darken-4">
                          Presentation Slides Link
                        </div>
                        <div class="text-caption text-indigo-darken-2 text-truncate">
                          {{ section.latestPresentationUrl }}
                        </div>
                      </div>
                    </div>

                    <div class="d-flex align-center ga-2 flex-shrink-0">
                      <v-btn
                        color="indigo-darken-1"
                        variant="flat"
                        size="small"
                        rounded="lg"
                        append-icon="mdi-open-in-new"
                        :href="section.latestPresentationUrl"
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        Open Slides
                      </v-btn>
                    </div>
                  </div>
                </div>

                <!-- Previous Versions (if student submitted multiple versions) -->
                <div v-if="section.olderVersions.length" class="mb-4">
                  <div class="text-caption font-weight-bold text-uppercase text-medium-emphasis mb-2">
                    Previous Submission Versions
                  </div>
                  <div
                    v-for="ver in section.olderVersions"
                    :key="ver._id || ver.version"
                    class="older-version-row d-flex flex-wrap align-center justify-space-between ga-2 pa-3 mb-2"
                  >
                    <div>
                      <span class="font-weight-bold text-caption text-blue-grey-darken-4">
                        Version {{ ver.version }}
                      </span>
                      <span class="text-caption text-medium-emphasis ml-2">
                        · {{ formatDateTime(ver.submittedAt) }}
                      </span>
                      <div v-if="ver.file?.fileName" class="text-caption text-medium-emphasis">
                        {{ ver.file.fileName }}
                      </div>
                    </div>

                    <div class="d-flex align-center ga-2">
                      <v-btn
                        v-if="ver.file?.fileUrl"
                        size="x-small"
                        variant="tonal"
                        color="red-darken-1"
                        prepend-icon="mdi-eye"
                        :loading="openingFileKey === `${section.key}-v${ver.version}`"
                        @click="openPdfDocument(ver.file.fileUrl, `${section.key}-v${ver.version}`)"
                      >
                        View PDF (v{{ ver.version }})
                      </v-btn>
                      <v-btn
                        v-if="ver.presentationUrl"
                        size="x-small"
                        variant="tonal"
                        color="indigo-darken-1"
                        append-icon="mdi-open-in-new"
                        :href="ver.presentationUrl"
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        Open Slides (v{{ ver.version }})
                      </v-btn>
                    </div>
                  </div>
                </div>

                <!-- Evaluations List -->
                <div class="text-caption font-weight-bold text-uppercase text-medium-emphasis mb-2">
                  Scores &amp; Evaluator Feedback
                </div>

                <v-alert v-if="!section.evaluations.length" type="info" variant="tonal" density="compact">
                  No evaluation scores recorded for this phase yet.
                </v-alert>

                <v-card
                  v-for="(evaluation, i) in section.evaluations"
                  :key="evaluation._id || i"
                  variant="outlined"
                  class="evaluation-row mb-2"
                  elevation="0"
                >
                  <div class="d-flex flex-wrap align-start justify-space-between ga-3 pa-4">
                    <div>
                      <div class="font-weight-bold text-blue-grey-darken-4">{{ evaluatorName(evaluation) }}</div>
                      <div class="text-caption text-medium-emphasis">
                        {{ roleLabel(evaluation.evaluatorRole) }} · {{ formatDateTime(evaluation.evaluatedAt) }}
                      </div>
                      <p v-if="evaluation.feedback" class="text-body-2 mt-2 mb-0">{{ evaluation.feedback }}</p>
                      <p v-else class="text-caption text-medium-emphasis mt-2 mb-0">No feedback provided</p>
                    </div>
                    <v-chip color="blue-lighten-5" class="text-blue-darken-3 font-weight-bold">
                      {{ evaluation.score }} / {{ evaluation.maxScore }}
                    </v-chip>
                  </div>
                </v-card>
              </div>
            </div>
          </v-expand-transition>
        </v-card>
      </template>
    </div>
  </v-container>
</template>

<script setup>
import { computed, onMounted, ref } from 'vue'
import { useRoute } from 'vue-router'
import { submissionAPI, projectAPI, degreeProgramAPI, API_ORIGIN } from '@/services/api'
import { formatMajorLabel } from '@/utils/academicCatalog'
import { getProjectPhases, PHASE_LABELS } from '@/utils/projectPhases'

const route = useRoute()
const project = ref(history.state?.project || null)
const degreePrograms = ref([])
const submissions = ref([])
const loading = ref(false)
const error = ref('')
const openingFileKey = ref('')

const phaseDefinitions = computed(() =>
  getProjectPhases(project.value).map(key => ({
    key,
    label: PHASE_LABELS[key] || key
  }))
)

const sections = ref([])

const totalScore = computed(() =>
  sections.value.reduce((sum, section) => sum + (Number(section.phaseScore) || 0), 0)
)

const evaluatedPhaseCount = computed(() =>
  sections.value.filter(s => s.evaluations.length > 0).length
)

function unwrap(response) {
  return Array.isArray(response?.data) ? response.data : Array.isArray(response) ? response : []
}

function majorLabel(value) {
  return formatMajorLabel(value, degreePrograms.value) || 'Department not specified'
}

function evaluatorName(e) {
  const u = e.evaluator || {}
  if (typeof u === 'string') return u
  return [u.firstName, u.lastName].filter(Boolean).join(' ') || u.name || 'Evaluator'
}

function roleLabel(role) {
  if (role === 'advisor') return 'Advisor'
  if (role === 'coAdvisor') return 'Co-Advisor'
  if (role === 'committee') return 'Committee'
  return role || 'Evaluator'
}

function formatDate(value) {
  if (!value) return '—'
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? '—' : date.toLocaleDateString('en-GB')
}

function formatDateTime(value) {
  if (!value) return '—'
  const date = new Date(value)
  return Number.isNaN(date.getTime())
    ? '—'
    : date.toLocaleString('en-GB', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
      })
}

function computePhaseScore(evaluations) {
  if (!evaluations.length) return 0
  const latestAdvisorEval = evaluations
    .filter(e => e.evaluatorRole === 'advisor' || e.evaluatorRole === 'coAdvisor')
    .sort((a, b) => new Date(b.evaluatedAt || 0) - new Date(a.evaluatedAt || 0))[0]

  const committeeTotal = evaluations
    .filter(e => e.evaluatorRole === 'committee')
    .reduce((sum, e) => sum + Number(e.score || 0), 0)

  return committeeTotal + Number(latestAdvisorEval?.score || 0)
}

async function openPdfDocument(fileUrl, key) {
  if (!fileUrl) {
    error.value = 'PDF file URL is not available.'
    return
  }

  openingFileKey.value = key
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
      throw new Error(
        response.status === 401 || response.status === 403
          ? 'You do not have permission to view this PDF or your session expired.'
          : `Unable to open PDF (HTTP ${response.status})`
      )
    }

    const blob = await response.blob()
    if (!blob.size) {
      throw new Error('The PDF file is empty.')
    }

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
    error.value = err.message || 'Unable to open the PDF file.'
  } finally {
    openingFileKey.value = ''
  }
}

async function loadScores() {
  loading.value = true
  error.value = ''
  try {
    const catalog = await degreeProgramAPI.getAll().catch(() => ({ programs: [] }))
    degreePrograms.value = catalog.programs || []
    if (!project.value?._id && route.params.projectId) {
      const projectResponse = await projectAPI.getById(route.params.projectId)
      project.value = projectResponse?.data || projectResponse?.project || projectResponse
    }
    if (!project.value?._id) {
      throw new Error('Project information is unavailable. Please return to the project list and open Scores again.')
    }

    const definitions = phaseDefinitions.value
    const response = await submissionAPI.getByProject(project.value._id)
    submissions.value = unwrap(response)

    sections.value = definitions.map(def => {
      const submission = submissions.value.find(s => s.phase === def.key) || null
      const allVersions = [...(submission?.versions || [])].sort(
        (a, b) => Number(b.version) - Number(a.version)
      )
      const latestVersion =
        allVersions.find(v => Number(v.version) === Number(submission?.currentVersion)) ||
        allVersions[0] ||
        null

      const olderVersions = allVersions.filter(
        v => Number(v.version) !== Number(latestVersion?.version) && (v.file?.fileUrl || v.presentationUrl)
      )

      const evaluations = latestVersion?.evaluations || []
      const phaseScore = computePhaseScore(evaluations)
      const latestFile = latestVersion?.file?.fileUrl ? latestVersion.file : null
      const latestPresentationUrl = latestVersion?.presentationUrl || ''
      const hasSubmission = Boolean(latestFile || latestPresentationUrl)

      return {
        ...def,
        open: hasSubmission || evaluations.length > 0,
        submission,
        latestVersion,
        olderVersions,
        latestFile,
        latestPresentationUrl,
        hasSubmission,
        evaluations,
        phaseScore,
        scoreLabel: evaluations.length ? `${phaseScore} / 20 pts` : 'Not evaluated'
      }
    })
  } catch (err) {
    error.value = err.message || 'Unable to load project evaluations.'
  } finally {
    loading.value = false
  }
}

onMounted(loadScores)
</script>

<style scoped>
.score-page {
  position: relative;
  isolation: isolate;
  min-height: 100vh;
  background: #f8f8ff;
  overflow: hidden;
}

.score-bg {
  position: fixed;
  inset: 0;
  z-index: -1;
  overflow: hidden;
  pointer-events: none;
}

.blob {
  position: absolute;
  border-radius: 50%;
  filter: blur(80px);
  opacity: 0.45;
  animation: float 12s ease-in-out infinite alternate;
}

.b1 {
  width: 520px;
  height: 520px;
  top: -120px;
  right: -80px;
  background: radial-gradient(circle, #c7d2fe, #a5b4fc);
}

.b2 {
  width: 400px;
  height: 400px;
  bottom: -60px;
  left: -100px;
  background: radial-gradient(circle, #fecdd3, #fda4af);
  animation-delay: 3s;
}

.b3 {
  width: 300px;
  height: 300px;
  top: 30%;
  left: 20%;
  background: radial-gradient(circle, #bbf7d0, #86efac);
  animation-delay: 6s;
}

.b4 {
  width: 350px;
  height: 350px;
  bottom: 10%;
  right: 15%;
  background: radial-gradient(circle, #e0e7ff, #c7d2fe);
  animation-delay: 2s;
}

@keyframes float {
  to {
    transform: translate(18px, -20px) scale(1.04);
  }
}

.score-content {
  position: relative;
  z-index: 1;
  max-width: 1180px;
  margin: auto;
}

.score-header,
.phase-card {
  border: 1px solid rgba(255, 255, 255, 0.9) !important;
  border-radius: 20px !important;
  background: rgba(255, 255, 255, 0.92) !important;
  backdrop-filter: blur(14px);
  box-shadow: 0 4px 20px rgba(79, 70, 229, 0.05) !important;
}

.total-score {
  min-width: 160px;
  padding: 14px 20px;
  border-radius: 16px;
  background: #eff6ff;
}

.phase-heading {
  display: flex;
  width: 100%;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 18px 22px;
  text-align: left;
  background: transparent;
  border: 0;
  cursor: pointer;
}

.attachment-box {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 14px;
  padding: 12px 16px;
  border-radius: 12px;
}

.pdf-box {
  background: #fef2f2;
  border: 1px solid #fecaca;
}

.slide-box {
  background: #eef2ff;
  border: 1px solid #c7d2fe;
}

.file-badge {
  display: grid;
  place-items: center;
  width: 38px;
  height: 38px;
  border-radius: 10px;
  color: #ffffff;
  font-size: 11px;
  font-weight: 800;
  flex-shrink: 0;
}

.pdf-badge {
  background: #ef4444;
}

.slide-badge {
  background: #4f46e5;
}

.older-version-row {
  border-radius: 10px;
  background: #f8fafc;
  border: 1px solid #e2e8f0;
}

.evaluation-row {
  border-color: #e5eaf2 !important;
  border-radius: 14px !important;
  background: rgba(255, 255, 255, 0.8) !important;
}

@media (max-width: 600px) {
  .phase-heading {
    padding: 15px;
    align-items: flex-start;
  }

  .total-score {
    width: 100%;
  }

  .attachment-box {
    flex-direction: column;
    align-items: flex-start;
  }
}
</style>