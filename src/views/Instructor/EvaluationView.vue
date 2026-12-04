<template>
  <div class="evaluation-page">
    <InstructorAppBar />

    <div class="bg-mesh" aria-hidden="true">
      <span class="blob blob-1"></span>
      <span class="blob blob-2"></span>
      <span class="blob blob-3"></span>
    </div>

    <main class="content">
      <v-btn
        variant="text"
        color="blue-darken-3"
        prepend-icon="mdi-arrow-left"
        class="mb-4 font-weight-bold px-0"
        @click="goBack"
      >
        Back to Evaluations
      </v-btn>

      <div v-if="loading" class="notice">Loading project evaluation data...</div>
      <div v-else-if="errorMessage" class="notice error">{{ errorMessage }}</div>

      <template v-else-if="project">
        <!-- Clean Project Header -->
        <section class="top-card">
          <div class="project-topline">
            <div class="badge-group">
              <span class="ay-badge">
                Academic Year: {{ project.academicYear || '—' }}
              </span>
              <span class="ay-badge">
                Semester: {{ projectSemester }}
              </span>
              <span class="role-badge">
                Role: {{ roleLabel }}
              </span>
            </div>

            <div class="score-badge">
              <span class="lbl">Total Score</span>
              <span class="num">{{ totalScore }} / 100</span>
            </div>
          </div>

          <div class="proj-en">
            {{ project.projectNameEN || project.projectNameTH || 'Untitled Project' }}
          </div>

          <div v-if="project.projectNameTH" class="proj-th">
            {{ project.projectNameTH }}
          </div>
        </section>

        <!-- Evaluation Progress Section -->
        <div class="intro-row">
          <div>
            <h2>Evaluation Progress</h2>
            <p>Select an evaluation stage to review submissions and enter or update scores.</p>
          </div>
          <span class="role-pill">{{ roleLabel }} · Evaluation</span>
        </div>

        <div class="stage-list">
          <article
            v-for="(phase, index) in phases"
            :key="phase.value"
            class="stage-card"
            :class="{
              'stage-active': expandedPhase === phase.value,
              'stage-done': hasMyEvaluation(phase.value),
              'stage-disabled': !isPhaseAvailable(phase.value)
            }"
          >
            <button
              class="stage-header"
              type="button"
              :disabled="!isPhaseAvailable(phase.value)"
              @click="togglePhase(phase.value)"
            >
              <div class="stage-left">
                <span class="stage-number" :class="{ 'number-done': hasMyEvaluation(phase.value) }">
                  <span v-if="hasMyEvaluation(phase.value)">✓</span>
                  <span v-else>{{ index + 1 }}</span>
                </span>
                <span class="stage-titles">
                  <b>{{ phase.label }} (20%)</b>
                  <small>{{ stageSubtitle(phase.value) }}</small>
                </span>
              </div>

              <div class="stage-right">
                <span
                  class="stage-status"
                  :class="stageStatusClass(phase.value)"
                >
                  {{ stageStatusText(phase.value) }}
                </span>
                <strong>{{ phaseScoreLabel(phase.value) }}</strong>
                <span class="chevron" :class="{ rotated: expandedPhase === phase.value }">⌄</span>
              </div>
            </button>

            <div v-if="expandedPhase === phase.value && isPhaseAvailable(phase.value)" class="stage-body">
              <div class="submission-panel">
                <!-- Show Submission Header & Document ONLY for non-progress phases -->
                <template v-if="!isProgressOnlyPhase(phase.value)">
                  <div class="panel-heading">
                    <div>
                      <b>Student Submission</b>
                      <small>Latest document or presentation submitted by the student</small>
                    </div>
                    <span class="version-chip" v-if="submissionFor(phase.value)">
                      Version {{ submissionFor(phase.value).currentVersion }}
                    </span>
                  </div>

                  <template v-if="submissionFor(phase.value)">
                    <div class="document-line" v-if="latestVersion(submissionFor(phase.value))?.file?.fileUrl">
                      <div class="document-symbol">PDF</div>
                      <div class="document-info">
                        <b>{{ latestVersion(submissionFor(phase.value))?.file?.fileName || phase.label }}</b>
                        <small>Submitted {{ formatDate(latestVersion(submissionFor(phase.value))?.submittedAt) }}</small>
                      </div>
                      <button
                        class="outline-btn"
                        :disabled="openingDocumentId === submissionFor(phase.value)._id"
                        @click="openDocument(submissionFor(phase.value))"
                      >
                        {{ openingDocumentId === submissionFor(phase.value)._id ? 'Opening...' : 'View Document ↗' }}
                      </button>
                    </div>

                    <div class="document-line" v-else-if="latestVersion(submissionFor(phase.value))?.presentationUrl">
                      <div class="document-symbol link-symbol">URL</div>
                      <div class="document-info">
                        <b>Final Presentation Link</b>
                        <small>Submitted {{ formatDate(latestVersion(submissionFor(phase.value))?.submittedAt) }}</small>
                      </div>
                      <a
                        class="outline-btn"
                        :href="latestVersion(submissionFor(phase.value)).presentationUrl"
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        Open Presentation ↗
                      </a>
                    </div>
                  </template>
                </template>

                <!-- Evaluation Form -->
                <div class="evaluation-form" :class="{ 'no-top-margin': isProgressOnlyPhase(phase.value) }">
                  <div class="form-heading">
                    <div>
                      <div class="form-title-row">
                        <h3>Evaluation Form</h3>
                        <span v-if="getMyEvaluation()" class="evaluated-badge">
                          ✓ Score Saved
                        </span>
                      </div>
                      <p>Enter score according to the CE Senior Project Evaluation rubric</p>
                    </div>
                    <div class="max-score">
                      <small>MAX SCORE</small>
                      <b>{{ maxScoreFor(phase.value) }}</b>
                    </div>
                  </div>

                  <div class="score-entry">
                    <label for="evaluation-score">Score Awarded</label>
                    <div class="score-input-wrap">
                      <input
                        id="evaluation-score"
                        v-model.number="score"
                        type="number"
                        min="0"
                        :max="maxScoreFor(phase.value)"
                        step="0.5"
                        placeholder="0"
                      />
                      <span>/ {{ maxScoreFor(phase.value) }} Points</span>
                    </div>
                    <small class="score-guide">{{ scoreGuidance(phase.value) }}</small>
                  </div>

                  <label class="feedback-label" for="evaluation-feedback">Comment / Feedback</label>
                  <textarea
                    id="evaluation-feedback"
                    v-model="feedback"
                    rows="4"
                    placeholder="Write feedback or suggestions for the student..."
                  ></textarea>

                  <p v-if="scoreError" class="field-error">{{ scoreError }}</p>
                  <p v-if="successMessage" class="success-message">{{ successMessage }}</p>

                  <!-- Distinct Save Score & Update Score Buttons -->
                  <div class="score-actions">
                    <button
                      class="secondary-btn"
                      type="button"
                      @click="resetDraft"
                      :disabled="saving"
                    >
                      Reset
                    </button>

                    <button
                      v-if="getMyEvaluation()"
                      class="update-score-btn"
                      type="button"
                      @click="saveEvaluation"
                      :disabled="saving"
                    >
                      <span class="btn-icon">✎</span>
                      <span>{{ saving ? 'Updating Score...' : 'Update Score' }}</span>
                    </button>

                    <button
                      v-else
                      class="save-score-btn"
                      type="button"
                      @click="saveEvaluation"
                      :disabled="saving"
                    >
                      <span class="btn-icon">✓</span>
                      <span>{{ saving ? 'Saving Score...' : 'Save Score' }}</span>
                    </button>
                  </div>
                </div>

                <!-- Evaluation History -->
                <div class="saved-evaluations">
                  <h3>Evaluation History</h3>
                  <div v-if="!(latestVersion(submissionFor(phase.value))?.evaluations || []).length" class="empty-history">
                    No evaluations recorded for this stage yet.
                  </div>
                  <article
                    v-for="item in (latestVersion(submissionFor(phase.value))?.evaluations || [])"
                    :key="item._id || `${item.evaluatorRole}-${item.score}`"
                    class="evaluation-history-row"
                  >
                    <div>
                      <b>{{ item.evaluatorRole === 'advisor' ? 'Advisor' : 'Committee' }}: {{ personName(item.evaluator) }}</b>
                      <small>{{ formatDate(item.evaluatedAt) }}</small>
                    </div>
                    <strong>{{ item.score }} / {{ item.maxScore }}</strong>
                    <p v-if="item.feedback">{{ item.feedback }}</p>
                  </article>
                </div>
              </div>
            </div>
          </article>
        </div>

        <!-- Score Summary -->
        <section class="summary-card">
          <div class="summary-heading">
            <div>
              <h2>Score Summary</h2>
              <p>Recorded scores broken down by evaluation stage</p>
            </div>
            <strong>{{ totalScore }} / 100</strong>
          </div>
          <div class="summary-list">
            <div v-for="phase in phases" :key="phase.value" class="summary-row">
              <span>{{ phase.label }}</span>
              <b>{{ phaseScore(phase.value) }}</b>
            </div>
          </div>
        </section>
      </template>
    </main>
  </div>
</template>

<script setup>
import { computed, onMounted, ref } from 'vue'
import { getProjectPhases, PHASE_LABELS, getPhaseMaxScore } from '../../utils/projectPhases.js'
import { useRoute, useRouter } from 'vue-router'
import InstructorAppBar from '@/components/appbar/InstructorAppBar.vue'

const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000/api').replace(/\/$/, '')
const route = useRoute()
const router = useRouter()

function goBack() {
  if (window.history.length > 1) {
    router.back()
  } else {
    router.push({ name: 'instructor-evaluations' })
  }
}

const project = ref(null)
const submissions = ref([])
const currentUser = ref(null)

const loading = ref(true)
const saving = ref(false)
const errorMessage = ref('')
const successMessage = ref('')
const scoreError = ref('')
const openingDocumentId = ref('')

const score = ref(0)
const feedback = ref('')
const selectedPhase = ref('proposal')
const expandedPhase = ref('')

const PROGRESS_PHASES = ['progress1', 'progress2', 'progress3']

function isProgressOnlyPhase(phaseValue) {
  return PROGRESS_PHASES.includes(phaseValue)
}

const projectSemester = computed(() => {
  const sem = String(project.value?.semester || project.value?.academicTerm?.semester || '').trim()
  return sem || '—'
})

const phases = computed(() => getProjectPhases(project.value).map(value => ({
  value,
  label: PHASE_LABELS[value] || value
})))

function idOf(value) {
  if (!value) return ''
  return String(typeof value === 'object' ? (value._id || value.id || '') : value)
}

// ตรวจสอบเฉพาะ Advisor หลัก และ Committee (Co-Advisor ไม่มีสิทธิ์ให้คะแนน)
const role = computed(() => {
  const userId = idOf(currentUser.value)
  if (!userId || !project.value) return ''

  const advisorId = idOf(project.value.advisor)
  const committeeIds = (project.value.committee || []).map(idOf)

  if (advisorId && advisorId === userId) return 'advisor'
  if (committeeIds.includes(userId)) return 'committee'
  return ''
})

const roleLabel = computed(() => {
  const userId = idOf(currentUser.value)
  if (userId && project.value) {
    if (idOf(project.value.advisor) === userId) return 'Advisor'
    if (idOf(project.value.coAdvisor) === userId) return 'Co-Advisor'
    if ((project.value.committee || []).map(idOf).includes(userId)) return 'Committee'
  }
  return role.value === 'advisor' ? 'Advisor' : 'Committee'
})

const availablePhases = computed(() => {
  if (!role.value) return []
  return phases.value.filter(phase =>
    getPhaseMaxScore(project.value, phase.value, role.value) > 0
  )
})

const scoreMax = computed(() => getPhaseMaxScore(project.value, selectedPhase.value, role.value))

const selectedSubmission = computed(() =>
  submissions.value.find(item => item.phase === selectedPhase.value) || null
)

const submissionFor = (phaseValue) =>
  submissions.value.find(item => item.phase === phaseValue) || null

const phaseHasSubmission = (phaseValue) => {
  if (isProgressOnlyPhase(phaseValue)) return true
  return Boolean(submissionFor(phaseValue))
}

function isPhaseAvailable(phaseValue) {
  const roleAllowed = availablePhases.value.some(p => p.value === phaseValue)
  if (!roleAllowed) return false
  if (isProgressOnlyPhase(phaseValue)) return true
  return Boolean(submissionFor(phaseValue))
}

const hasMyEvaluation = (phaseValue) => {
  const submission = submissionFor(phaseValue)
  const version = submission && latestVersion(submission)
  if (!version) return false
  const myId = idOf(currentUser.value)
  return (version.evaluations || []).some(item => idOf(item.evaluator) === myId)
}

const maxScoreFor = (phaseValue) => getPhaseMaxScore(project.value, phaseValue, role.value)

const phaseScoreLabel = (phaseValue) => phaseScore(phaseValue)

function stageSubtitle(phaseValue) {
  if (!availablePhases.value.some(p => p.value === phaseValue)) {
    return 'Not assigned to your evaluation role'
  }
  if (isProgressOnlyPhase(phaseValue)) {
    return hasMyEvaluation(phaseValue)
      ? 'Evaluation recorded'
      : 'Ready for evaluation'
  }
  const version = latestVersion(submissionFor(phaseValue) || {})
  return version?.submittedAt ? `Submitted ${formatDate(version.submittedAt)}` : 'Waiting for student submission'
}

function stageStatusText(phaseValue) {
  if (!availablePhases.value.some(p => p.value === phaseValue)) return 'Not Assigned'
  if (hasMyEvaluation(phaseValue)) return 'Evaluated'
  if (isProgressOnlyPhase(phaseValue)) return 'Ready to Evaluate'
  return phaseHasSubmission(phaseValue) ? 'Pending Review' : 'Not Submitted'
}

function stageStatusClass(phaseValue) {
  if (!availablePhases.value.some(p => p.value === phaseValue)) return 'status-wait'
  if (hasMyEvaluation(phaseValue)) return 'status-done'
  if (isProgressOnlyPhase(phaseValue) || phaseHasSubmission(phaseValue)) return 'status-pending'
  return 'status-wait'
}

const scoreGuidance = (phaseValue) => {
  const max = maxScoreFor(phaseValue)
  if (max === 5) return 'Fair: < 2 · Good: 3–4 · Excellence: 5'
  if (max === 10) return 'Fair: < 5 · Good: 5–7 · Excellence: > 7'
  if (max === 20) return 'Fair: < 10 · Good: 10–15 · Excellence: > 15'
  return ''
}

function togglePhase(phaseValue) {
  if (!isPhaseAvailable(phaseValue)) return
  expandedPhase.value = expandedPhase.value === phaseValue ? '' : phaseValue
  selectedPhase.value = phaseValue
  loadEvaluationDraft()
}

const currentVersion = computed(() => {
  if (!selectedSubmission.value) return null

  return (selectedSubmission.value.versions || []).find(
    item => item.version === selectedSubmission.value.currentVersion
  ) || null
})

const currentEvaluations = computed(() =>
  currentVersion.value?.evaluations || []
)

const totalScore = computed(() =>
  phases.value.reduce((sum, phase) => {
    return sum + phaseScoreNumber(phase.value)
  }, 0)
)

function token() {
  return localStorage.getItem('auth_token')
}

async function apiRequest(path, options = {}) {
  const headers = {
    ...(token() ? { Authorization: `Bearer ${token()}` } : {}),
    ...(options.body ? { 'Content-Type': 'application/json' } : {}),
    ...(options.headers || {})
  }

  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...options,
    headers
  })

  const data = await response.json().catch(() => ({}))

  if (!response.ok) {
    throw new Error(data.message || `Request failed (${response.status})`)
  }

  return data
}

function personName(person) {
  if (!person) return '-'
  if (typeof person === 'string') {
    return person.includes('@') ? person.split('@')[0] : person
  }

  if (person.email && person.email.includes('@')) {
    return person.email.split('@')[0]
  }

  const fullName = [person.firstName, person.lastName].filter(Boolean).join(' ').trim()
  if (fullName) return fullName

  if (person.name || person.fullName) return person.name || person.fullName
  if (person.studentId) return person.studentId
  return '-'
}

function latestVersion(submission) {
  if (!submission) return null
  return (submission.versions || []).find(
    version => version.version === submission.currentVersion
  ) || submission.versions?.[submission.versions.length - 1]
}

function getMyEvaluation() {
  const myId = idOf(currentUser.value)

  return currentEvaluations.value.find(item => idOf(item.evaluator) === myId)
}

function loadEvaluationDraft() {
  scoreError.value = ''
  successMessage.value = ''

  const existing = getMyEvaluation()

  if (existing) {
    score.value = existing.score
    feedback.value = existing.feedback || ''
  } else {
    score.value = 0
    feedback.value = ''
  }
}

function resetDraft() {
  const existing = getMyEvaluation()
  score.value = existing ? existing.score : 0
  feedback.value = existing ? (existing.feedback || '') : ''
  scoreError.value = ''
  successMessage.value = ''
}

function phaseScoreNumber(phaseValue) {
  const submission = submissions.value.find(
    item => item.phase === phaseValue
  )

  if (!submission) return 0

  const version = (submission.versions || []).find(
    item => item.version === submission.currentVersion
  )

  if (!version) return 0

  const sharedAdvisorEvaluation = (version.evaluations || [])
    .filter(evaluation => evaluation.evaluatorRole === 'advisor')
    .sort((a, b) => new Date(b.evaluatedAt || 0) - new Date(a.evaluatedAt || 0))[0]

  const committeeScore = (version.evaluations || [])
    .filter(evaluation => evaluation.evaluatorRole === 'committee')
    .reduce((sum, evaluation) => sum + Number(evaluation.score || 0), 0)

  return committeeScore + Number(sharedAdvisorEvaluation?.score || 0)
}

function phaseScore(phaseValue) {
  const max = 20
  const submission = submissions.value.find(
    item => item.phase === phaseValue
  )

  if (!submission) return `- / ${max} Points`

  const version = (submission.versions || []).find(
    item => item.version === submission.currentVersion
  )

  if (!version || !(version.evaluations || []).length) {
    return `- / ${max} Points`
  }

  const total = phaseScoreNumber(phaseValue)
  return `${total} / ${max} Points`
}

function formatDate(value) {
  if (!value) return '-'

  return new Date(value).toLocaleString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  })
}

async function saveEvaluation() {
  scoreError.value = ''
  successMessage.value = ''

  if (
    !Number.isFinite(Number(score.value)) ||
    Number(score.value) < 0 ||
    Number(score.value) > scoreMax.value
  ) {
    scoreError.value = `Please enter a score between 0 and ${scoreMax.value}.`
    return
  }

  saving.value = true

  try {
    let targetSubmission = selectedSubmission.value

    if (!targetSubmission && isProgressOnlyPhase(selectedPhase.value)) {
      const created = await apiRequest('/submissions', {
        method: 'POST',
        body: JSON.stringify({
          projectId: project.value._id,
          phase: selectedPhase.value,
          title: PHASE_LABELS[selectedPhase.value] || selectedPhase.value,
          description: 'Progress evaluation record',
          submittedBy: idOf(project.value.leader) || idOf(currentUser.value)
        })
      })
      const createdSub = created.data || created
      if (createdSub?._id) {
        submissions.value.push(createdSub)
        targetSubmission = createdSub
      }
    }

    if (!targetSubmission) {
      throw new Error('Submission record not found for this stage.')
    }

    const wasAlreadyEvaluated = Boolean(getMyEvaluation())

    const result = await apiRequest(
      `/submissions/${encodeURIComponent(targetSubmission._id)}/review`,
      {
        method: 'PUT',
        body: JSON.stringify({
          version: targetSubmission.currentVersion || 1,
          score: Number(score.value),
          feedback: feedback.value
        })
      }
    )

    if (result.data) {
      const updatedSubmission = result.data
      const index = submissions.value.findIndex(
        item => item._id === updatedSubmission._id
      )

      if (index !== -1) {
        submissions.value[index] = updatedSubmission
      }
    }

    if (project.value) {
      project.value.structureLocked = true
      project.value.structureLockedAt = new Date().toISOString()
    }

    successMessage.value = wasAlreadyEvaluated
      ? 'Score has been updated successfully.'
      : 'Score has been saved successfully.'
    loadEvaluationDraft()
  } catch (error) {
    scoreError.value = error.message || 'Unable to save evaluation score.'
  } finally {
    saving.value = false
  }
}

async function openDocument(submission) {
  const version = latestVersion(submission)
  const fileUrl = version?.file?.fileUrl

  if (!fileUrl) {
    errorMessage.value = 'PDF file URL not found in this submission.'
    return
  }

  openingDocumentId.value = submission._id
  errorMessage.value = ''
  let objectUrl = ''

  try {
    const backendOrigin = API_BASE_URL.replace(/\/api\/?$/, '')
    const documentUrl = /^https?:\/\//i.test(fileUrl)
      ? fileUrl
      : `${backendOrigin}${fileUrl.startsWith('/') ? '' : '/'}${fileUrl}`

    const requestHeaders = {}
    const parsedUrl = new URL(documentUrl, window.location.origin)
    const backendUrl = new URL(backendOrigin)

    if (parsedUrl.origin === backendUrl.origin && token()) {
      requestHeaders.Authorization = `Bearer ${token()}`
    }

    const response = await fetch(documentUrl, {
      headers: requestHeaders
    })

    if (!response.ok) {
      throw new Error(
        response.status === 401 || response.status === 403
          ? 'Access denied or session expired. Please log in again.'
          : `Failed to open document (HTTP ${response.status})`
      )
    }

    const contentType = response.headers.get('content-type') || ''

    if (
      !contentType.toLowerCase().includes('pdf') &&
      !fileUrl.toLowerCase().includes('.pdf')
    ) {
      const body = await response.clone().text().catch(() => '')

      if (body.trim().startsWith('{')) {
        let message = ''
        try {
          message = JSON.parse(body).message || ''
        } catch {}

        throw new Error(
          message || 'The server did not return a valid PDF file.'
        )
      }
    }

    const blob = await response.blob()

    if (!blob.size) {
      throw new Error('The PDF file is empty.')
    }

    objectUrl = URL.createObjectURL(
      new Blob([blob], { type: 'application/pdf' })
    )

    const opened = window.open(objectUrl, '_blank', 'noopener')

    if (!opened) {
      const link = document.createElement('a')
      link.href = objectUrl
      link.target = '_blank'
      link.rel = 'noopener'
      link.click()
    }

    setTimeout(() => URL.revokeObjectURL(objectUrl), 60000)
  } catch (error) {
    if (objectUrl) URL.revokeObjectURL(objectUrl)
    errorMessage.value = error.message || 'Unable to open document.'
  } finally {
    openingDocumentId.value = ''
  }
}

async function loadData() {
  loading.value = true
  errorMessage.value = ''

  try {
    const projectId = String(route.params.projectId || route.params.id || route.query.projectId || route.query.id || '')

    if (!projectId) {
      throw new Error('Project ID is missing from the URL.')
    }

    const [meResult, projectResult, submissionResult] = await Promise.all([
      apiRequest('/auth/me'),
      apiRequest(`/projects/${encodeURIComponent(projectId)}`),
      apiRequest(`/submissions/project/${encodeURIComponent(projectId)}`)
    ])

    currentUser.value = meResult.user || meResult.data
    project.value = projectResult.data || projectResult
    submissions.value = Array.isArray(submissionResult.data)
      ? submissionResult.data
      : []

    if (!['advisor', 'committee'].includes(role.value)) {
      throw new Error('Co-Advisor or unassigned users do not have evaluation permission for this project.')
    }

    const readyPhases = availablePhases.value.filter(phase => isPhaseAvailable(phase.value))
    const preferredPhase = project.value.currentPhase
    selectedPhase.value = readyPhases.some(phase => phase.value === preferredPhase)
      ? preferredPhase
      : readyPhases[0]?.value || availablePhases.value[0]?.value || 'proposal'

    expandedPhase.value = isPhaseAvailable(selectedPhase.value)
      ? selectedPhase.value
      : ''
    loadEvaluationDraft()
  } catch (error) {
    errorMessage.value = error.message
  } finally {
    loading.value = false
  }
}

onMounted(loadData)
</script>

<style scoped>
@import url('https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700;800&display=swap');

* { box-sizing: border-box; }

.evaluation-page {
  position: relative;
  min-height: 100vh;
  overflow-x: hidden;
  background: #f4f5ff;
  color: #1e293b;
  font-family: 'Plus Jakarta Sans', Inter, 'Segoe UI', sans-serif;
}

.bg-mesh {
  position: fixed;
  inset: 0;
  pointer-events: none;
  z-index: 0;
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
  right: -80px;
  top: -120px;
  background: radial-gradient(circle, #c7d2fe, #a5b4fc);
}

.blob-2 {
  width: 400px;
  height: 400px;
  left: -100px;
  bottom: -60px;
  background: radial-gradient(circle, #fecdd3, #fda4af);
}

.blob-3 {
  width: 300px;
  height: 300px;
  left: 20%;
  top: 30%;
  background: radial-gradient(circle, #bbf7d0, #86efac);
}

@keyframes blobFloat {
  0% { transform: translate(0, 0) scale(1); }
  100% { transform: translate(20px, -20px) scale(1.05); }
}

.content {
  position: relative;
  z-index: 1;
  max-width: 860px;
  margin: 0 auto;
  padding: 28px 24px 80px;
}

.top-card,
.summary-card {
  border: 1px solid rgba(226, 232, 240, 0.9);
  border-radius: 24px;
  padding: 26px;
  background: rgba(255, 255, 255, 0.85);
  backdrop-filter: blur(12px);
  box-shadow: 0 10px 30px rgba(35, 59, 104, 0.05);
  margin-bottom: 24px;
}

.project-topline {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  flex-wrap: wrap;
  gap: 14px;
  margin-bottom: 14px;
}

.badge-group {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
}

.ay-badge {
  font-size: 12px;
  font-weight: 700;
  color: #4f46e5;
  background: #eef2ff;
  padding: 5px 14px;
  border-radius: 50px;
}

.role-badge {
  font-size: 12px;
  font-weight: 700;
  color: #0369a1;
  background: #e0f2fe;
  padding: 5px 14px;
  border-radius: 50px;
}

.score-badge {
  background: linear-gradient(135deg, #4f46e5, #7c3aed);
  color: white;
  padding: 10px 20px;
  border-radius: 12px;
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  min-width: 120px;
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
  margin-top: 6px;
  line-height: 1.3;
  overflow-wrap: anywhere;
}

.proj-th {
  font-size: 16px;
  color: #64748b;
  font-weight: 500;
  margin-top: 2px;
}

.intro-row {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 15px;
  margin: 26px 2px 14px;
}

.intro-row h2,
.summary-heading h2 {
  margin: 0 0 4px;
  font-size: 20px;
  font-weight: 800;
  color: #1e293b;
}

.intro-row p,
.summary-heading p {
  margin: 0;
  color: #64748b;
  font-size: 13px;
}

.role-pill {
  padding: 8px 14px;
  border-radius: 30px;
  background: white;
  border: 1px solid #e2e8f0;
  color: #4f46e5;
  font-size: 12px;
  font-weight: 800;
  white-space: nowrap;
}

.stage-list {
  display: flex;
  flex-direction: column;
  gap: 14px;
}

.stage-card {
  border: 1px solid #e2e8f0;
  border-radius: 16px;
  overflow: hidden;
  background: rgba(255, 255, 255, 0.92);
  box-shadow: 0 6px 22px rgba(35, 59, 104, 0.04);
  transition: all 0.2s ease;
}

.stage-card.stage-active {
  border: 1.5px solid #4f46e5;
  box-shadow: 0 8px 25px rgba(79, 70, 229, 0.09);
}

.stage-card.stage-done {
  border: 1.5px solid #22c55e;
}

.stage-card.stage-disabled {
  opacity: 0.6;
}

.stage-header {
  width: 100%;
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 15px;
  padding: 18px 22px;
  text-align: left;
  border: 0;
  background: transparent;
  color: inherit;
  cursor: pointer;
  font-family: inherit;
}

.stage-header:disabled {
  cursor: not-allowed;
}

.stage-left,
.stage-right {
  display: flex;
  align-items: center;
  gap: 13px;
  min-width: 0;
}

.stage-number {
  width: 36px;
  height: 36px;
  display: grid;
  place-items: center;
  flex-shrink: 0;
  border: 2px solid #4f46e5;
  border-radius: 50%;
  color: #4f46e5;
  background: #eef2ff;
  font-weight: 800;
  font-size: 14px;
}

.stage-number.number-done {
  color: white;
  background: #22c55e;
  border-color: #22c55e;
}

.stage-titles {
  display: flex;
  flex-direction: column;
  gap: 3px;
}

.stage-titles b {
  font-size: 15px;
  color: #1e293b;
}

.stage-titles small {
  font-size: 12px;
  color: #94a3b8;
}

.stage-right {
  flex-shrink: 0;
}

.stage-right strong {
  color: #4f46e5;
  font-size: 13px;
  font-weight: 800;
  white-space: nowrap;
}

.stage-status {
  font-size: 12px;
  font-weight: 800;
  white-space: nowrap;
}

.status-pending { color: #d97706; }
.status-done { color: #16a34a; }
.status-wait { color: #94a3b8; }

.chevron {
  color: #94a3b8;
  font-size: 22px;
  line-height: 1;
  transition: transform 0.2s;
}

.chevron.rotated {
  transform: rotate(180deg);
}

.stage-body {
  border-top: 1px solid #edf1f7;
  padding: 20px;
  background: #fafbff;
}

.submission-panel {
  border-radius: 14px;
  background: white;
  border: 1px solid #e7edf6;
  padding: 18px;
}

.panel-heading,
.form-heading,
.summary-heading {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 15px;
}

.panel-heading b {
  font-size: 14px;
  color: #1e293b;
}

.panel-heading small {
  display: block;
  color: #64748b;
  font-size: 12px;
  margin-top: 2px;
}

.version-chip {
  padding: 5px 11px;
  border-radius: 20px;
  background: #eef2ff;
  color: #4f46e5;
  font-size: 11px;
  font-weight: 800;
}

.document-line {
  display: flex;
  align-items: center;
  gap: 12px;
  margin: 16px 0;
  padding: 12px 14px;
  border: 1px solid #eef2f7;
  border-radius: 10px;
  background: #fbfcff;
}

.document-symbol {
  display: grid;
  place-items: center;
  width: 38px;
  height: 40px;
  flex-shrink: 0;
  border-radius: 8px;
  color: white;
  background: #ef4444;
  font-size: 10px;
  font-weight: 900;
}

.document-symbol.link-symbol {
  background: #2563eb;
}

.document-info {
  display: flex;
  flex: 1;
  min-width: 0;
  flex-direction: column;
  gap: 3px;
}

.document-info b {
  overflow-wrap: anywhere;
  font-size: 13.5px;
  color: #1e293b;
}

.document-info small {
  color: #94a3b8;
  font-size: 11.5px;
}

.outline-btn {
  border: 1px solid #dce5f5;
  color: #4f46e5;
  background: white;
  border-radius: 8px;
  padding: 8px 12px;
  font-size: 12px;
  font-weight: 800;
  text-decoration: none;
  white-space: nowrap;
  cursor: pointer;
}

.outline-btn:hover:not(:disabled) {
  background: #eef2ff;
}

.outline-btn:disabled {
  opacity: 0.5;
}

.evaluation-form {
  margin-top: 16px;
  border: 1px solid #e0e7ff;
  border-radius: 14px;
  padding: 20px;
  background: #fcfcff;
}

.evaluation-form.no-top-margin {
  margin-top: 0;
}

.form-heading {
  margin-bottom: 18px;
}

.form-title-row {
  display: flex;
  align-items: center;
  gap: 10px;
}

.form-heading h3 {
  margin: 0;
  font-size: 17px;
  font-weight: 800;
  color: #1e293b;
}

.evaluated-badge {
  display: inline-flex;
  align-items: center;
  padding: 3px 10px;
  border-radius: 999px;
  background: #dcfce7;
  color: #15803d;
  font-size: 11px;
  font-weight: 800;
}

.form-heading p {
  margin: 4px 0 0;
  color: #64748b;
  font-size: 12.5px;
}

.max-score {
  display: flex;
  flex-direction: column;
  align-items: center;
  border-radius: 12px;
  padding: 8px 16px;
  color: #4f46e5;
  background: #eef2ff;
}

.max-score small {
  font-size: 9px;
  font-weight: 800;
  letter-spacing: 0.5px;
}

.max-score b {
  font-size: 22px;
  font-weight: 800;
}

.score-entry {
  max-width: 380px;
  margin-bottom: 16px;
}

.score-entry label,
.feedback-label {
  display: block;
  color: #334155;
  font-size: 13px;
  font-weight: 700;
  margin-bottom: 7px;
}

.score-input-wrap {
  display: flex;
  align-items: center;
  gap: 10px;
}

.score-input-wrap input {
  width: 130px;
  border: 1.5px solid #cbd5e1;
  border-radius: 10px;
  padding: 11px 14px;
  font: inherit;
  font-size: 18px;
  font-weight: 800;
  color: #1e293b;
  background: white;
  outline: none;
}

.score-input-wrap input:focus {
  border-color: #4f46e5;
  box-shadow: 0 0 0 3px rgba(79, 70, 229, 0.12);
}

.score-input-wrap span {
  color: #64748b;
  font-size: 13.5px;
  font-weight: 700;
}

.score-guide {
  display: block;
  color: #9a7a2c;
  font-size: 11.5px;
  margin-top: 7px;
}

.evaluation-form textarea {
  width: 100%;
  resize: vertical;
  border: 1.5px solid #cbd5e1;
  border-radius: 10px;
  padding: 12px 14px;
  font: inherit;
  font-size: 13.5px;
  color: #1e293b;
  background: white;
  outline: none;
}

.evaluation-form textarea:focus {
  border-color: #4f46e5;
  box-shadow: 0 0 0 3px rgba(79, 70, 229, 0.12);
}

.score-actions {
  display: flex;
  justify-content: flex-end;
  align-items: center;
  gap: 10px;
  margin-top: 18px;
}

.secondary-btn {
  border: 1px solid #cbd5e1;
  border-radius: 10px;
  padding: 11px 18px;
  color: #475569;
  background: #ffffff;
  font-family: inherit;
  font-size: 13.5px;
  font-weight: 700;
  cursor: pointer;
  transition: background 0.15s ease;
}

.secondary-btn:hover:not(:disabled) {
  background: #f1f5f9;
}

.save-score-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  min-width: 165px;
  border: 0;
  border-radius: 10px;
  padding: 12px 22px;
  color: #ffffff;
  background: linear-gradient(135deg, #4f46e5, #6366f1);
  box-shadow: 0 4px 14px rgba(79, 70, 229, 0.28);
  font-family: inherit;
  font-size: 14px;
  font-weight: 800;
  cursor: pointer;
  transition: all 0.18s ease;
}

.save-score-btn:hover:not(:disabled) {
  transform: translateY(-1px);
  box-shadow: 0 6px 18px rgba(79, 70, 229, 0.36);
}

.update-score-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  min-width: 165px;
  border: 0;
  border-radius: 10px;
  padding: 12px 22px;
  color: #ffffff;
  background: linear-gradient(135deg, #059669, #10b981);
  box-shadow: 0 4px 14px rgba(16, 185, 129, 0.28);
  font-family: inherit;
  font-size: 14px;
  font-weight: 800;
  cursor: pointer;
  transition: all 0.18s ease;
}

.update-score-btn:hover:not(:disabled) {
  transform: translateY(-1px);
  box-shadow: 0 6px 18px rgba(16, 185, 129, 0.36);
}

.btn-icon {
  font-size: 15px;
  font-weight: 900;
}

.save-score-btn:disabled,
.update-score-btn:disabled,
.secondary-btn:disabled {
  opacity: 0.55;
  cursor: not-allowed;
}

.field-error,
.success-message {
  font-size: 13px;
  font-weight: 600;
  margin: 12px 0 0;
  padding: 9px 12px;
  border-radius: 8px;
}

.field-error {
  color: #b91c1c;
  background: #fef2f2;
  border: 1px solid #fecaca;
}

.success-message {
  color: #15803d;
  background: #f0fdf4;
  border: 1px solid #bbf7d0;
}

.saved-evaluations {
  margin-top: 22px;
}

.saved-evaluations h3 {
  font-size: 14px;
  font-weight: 800;
  color: #1e293b;
  margin: 0 0 10px;
}

.empty-history {
  padding: 16px;
  text-align: center;
  color: #94a3b8;
  background: #f8faff;
  border: 1px dashed #cbd5e1;
  border-radius: 10px;
  font-size: 12.5px;
}

.evaluation-history-row {
  display: grid;
  grid-template-columns: 1fr auto;
  gap: 5px 12px;
  border: 1px solid #e2e8f0;
  border-radius: 10px;
  padding: 12px 14px;
  margin-top: 8px;
  background: #ffffff;
}

.evaluation-history-row div {
  display: flex;
  flex-direction: column;
  gap: 3px;
}

.evaluation-history-row b {
  font-size: 13px;
  color: #1e293b;
}

.evaluation-history-row small {
  color: #64748b;
  font-size: 11px;
}

.evaluation-history-row strong {
  color: #4f46e5;
  font-size: 14px;
  font-weight: 800;
}

.evaluation-history-row p {
  grid-column: 1 / -1;
  margin: 4px 0 0;
  color: #475569;
  font-size: 12.5px;
}

.summary-card {
  margin-top: 24px;
}

.summary-heading strong {
  color: #4f46e5;
  font-size: 21px;
  font-weight: 800;
}

.summary-list {
  margin-top: 10px;
}

.summary-row {
  display: flex;
  justify-content: space-between;
  padding: 13px 4px;
  border-bottom: 1px solid #edf1f7;
  font-size: 13.5px;
  color: #334155;
}

.summary-row b {
  color: #4f46e5;
  font-weight: 800;
}

.notice {
  padding: 16px 18px;
  border-radius: 12px;
  margin-bottom: 18px;
  color: #3730a3;
  background: #eef2ff;
  font-size: 13.5px;
  font-weight: 600;
  line-height: 1.6;
}

.notice.error {
  color: #b91c1c;
  background: #fef2f2;
  border: 1px solid #fecaca;
}

@media (max-width: 700px) {
  .content {
    padding: 20px 12px 50px;
  }

  .top-card,
  .summary-card {
    padding: 18px;
    border-radius: 18px;
  }

  .stage-header {
    padding: 15px 14px;
    align-items: flex-start;
  }

  .stage-left {
    gap: 9px;
  }

  .stage-right {
    flex-direction: column;
    align-items: flex-end;
    gap: 4px;
  }

  .stage-titles b {
    font-size: 13px;
  }

  .stage-status {
    font-size: 11px;
  }

  .stage-right strong {
    font-size: 12px;
  }

  .stage-body {
    padding: 12px;
  }

  .document-line {
    flex-wrap: wrap;
  }

  .outline-btn {
    margin-left: auto;
  }

  .intro-row {
    align-items: flex-start;
    flex-direction: column;
  }

  .score-actions {
    flex-direction: column-reverse;
  }

  .score-actions button {
    width: 100%;
  }
}
</style>