<template>
  <div class="dashboard-wrapper">
    <div class="bg-mesh">
      <div class="blob blob-1"></div>
      <div class="blob blob-2"></div>
      <div class="blob blob-3"></div>
      <div class="blob blob-4"></div>
    </div>

    <div class="container-content" :class="{ 'page-visible': isMounted }">
      <div class="page-header-row">
        <button type="button" class="btn-back" @click="goBack">
          <v-icon size="18">mdi-arrow-left</v-icon>
          <span>{{ languageState.locale === 'th' ? 'ย้อนกลับ' : 'Back' }}</span>
        </button>
        <h1 class="page-title">{{ t('projectArchive') }}</h1>
      </div>

      <div class="archive-card">

        <div class="filter-header">
          <div class="search-box">
            <v-icon class="search-icon">mdi-magnify</v-icon>
            <input
              v-model="searchQuery"
              type="text"
              :placeholder="t('searchProjects')"
              :aria-label="t('searchProjects')"
              maxlength="100"
            />
          </div>

          <div class="year-select-wrap">
            <select v-model="selectedYear" class="custom-select" :aria-label="t('academicYear')">
              <option value="">{{ t('allYears') }}</option>
              <option v-for="year in years" :key="year" :value="String(year)">
                {{ t('academicYear') }}: {{ year }}
              </option>
            </select>
            <v-icon class="select-arrow">mdi-chevron-down</v-icon>
          </div>
        </div>

        <div v-if="notice" class="archive-alert archive-alert-info" role="status">
          {{ notice }}
          <button class="alert-close" :aria-label="t('close')" @click="notice = ''">
            <v-icon size="16">mdi-close</v-icon>
          </button>
        </div>

        <div v-if="errorMessage" class="archive-alert archive-alert-error" role="alert">
          {{ errorMessage }}
          <button class="btn-retry" @click="loadArchive">{{ t('tryAgain') }}</button>
        </div>

        <div class="table-responsive" :aria-busy="loading">
          <table class="project-table">
            <thead>
              <tr>
                <th class="text-left">{{ t('projectTitle') }}</th>
                <th class="text-left">{{ t('academicYear') }}</th>
                <th class="text-left">{{ t('advisor') }}</th>
                <th class="text-center">{{ t('actions') }}</th>
              </tr>
            </thead>
            <tbody :class="{ 'is-loading': loading && projects.length }">
              <tr v-if="loading && !projects.length">
                <td colspan="4" class="state-cell">
                  <v-progress-circular indeterminate size="22" width="3" color="#4f46e5" class="mr-2" />
                  {{ t('archiveLoading') }}
                </td>
              </tr>
              <tr v-else-if="!loading && !projects.length && !errorMessage">
                <td colspan="4" class="state-cell">{{ t('archiveEmpty') }}</td>
              </tr>
              <tr v-for="project in projects" :key="project.id" class="table-row">
                <td class="project-title-cell">{{ displayTitle(project) }}</td>
                <td class="year-cell">{{ project.year }}</td>
                <td class="advisor-cell">{{ project.advisor || '-' }}</td>
                <td class="actions-cell">
                  <div class="btn-group">
                    <button class="btn-archive btn-abstract" @click="openAbstract(project)">
                      <v-icon start size="16">mdi-text-box-outline</v-icon> {{ t('abstract') }}
                    </button>
                    <button
                      class="btn-archive btn-paper"
                      :disabled="openingPaperId === project.id"
                      @click="openPaper(project)"
                    >
                      <v-progress-circular
                        v-if="openingPaperId === project.id"
                        indeterminate
                        size="14"
                        width="2"
                        class="mr-2"
                      />
                      <v-icon v-else start size="16">mdi-file-download-outline</v-icon>
                      {{ t('fullPaper') }}
                    </button>
                  </div>
                </td>
              </tr>
            </tbody>
          </table>
        </div>

        <div v-if="total > 0" class="pagination-container">
          <span class="result-count">{{ total }} {{ t('archiveResults') }}</span>
          <div v-if="totalPages > 1" class="pagination-wrap">
            <button
              class="page-arrow"
              :disabled="page <= 1 || loading"
              :aria-label="t('previousPage')"
              @click="goToPage(page - 1)"
            >
              <v-icon>mdi-arrow-left</v-icon>
            </button>
            <button
              v-for="n in visiblePages"
              :key="n"
              class="page-num"
              :class="{ active: n === page }"
              :aria-current="n === page ? 'page' : undefined"
              :disabled="loading"
              @click="goToPage(n)"
            >
              {{ n }}
            </button>
            <button
              class="page-arrow"
              :disabled="page >= totalPages || loading"
              :aria-label="t('nextPage')"
              @click="goToPage(page + 1)"
            >
              <v-icon>mdi-arrow-right</v-icon>
            </button>
          </div>
        </div>
      </div>
    </div>

    <v-dialog v-model="abstractDialog" max-width="720" scrollable>
      <v-card v-if="selectedProject" class="abstract-dialog">
        <v-card-title class="abstract-title">{{ displayTitle(selectedProject) }}</v-card-title>
        <v-card-subtitle class="abstract-meta">
          {{ t('academicYear') }}: {{ selectedProject.year }}
          <template v-if="selectedProject.advisor"> · {{ t('advisor') }}: {{ selectedProject.advisor }}</template>
        </v-card-subtitle>
        <v-divider />
        <v-card-text class="abstract-body">
          <h3 class="abstract-heading">{{ t('abstract') }}</h3>
          <p>{{ selectedProject.abstract || t('archiveNoAbstract') }}</p>
        </v-card-text>
        <v-card-actions>
          <v-btn variant="text" color="#10b981" prepend-icon="mdi-file-download-outline" @click="openPaper(selectedProject)">
            {{ t('fullPaper') }}
          </v-btn>
          <v-spacer />
          <v-btn variant="text" @click="abstractDialog = false">{{ t('close') }}</v-btn>
        </v-card-actions>
      </v-card>
    </v-dialog>
  </div>
</template>

<script setup>
import { ref, computed, onMounted, onBeforeUnmount, watch } from 'vue'
import { useRouter } from 'vue-router'
import { t, languageState } from '@/plugins/i18n'
import { archiveAPI } from '@/services/api'

const router = useRouter()

const PAGE_SIZE = 10
const SEARCH_DEBOUNCE_MS = 350

const isMounted = ref(false)
const loading = ref(false)
const errorMessage = ref('')
const notice = ref('')

const projects = ref([])
const years = ref([])
const total = ref(0)
const totalPages = ref(1)
const page = ref(1)

const searchQuery = ref('')
const selectedYear = ref('') // '' = all academic years

const abstractDialog = ref(false)
const selectedProject = ref(null)
const openingPaperId = ref('')

let requestSeq = 0
let searchTimer = null

function goBack() {
  if (window.history.length > 1) {
    router.back()
  } else {
    router.push('/')
  }
}

const displayTitle = (project) => {
  const th = project.titleTH
  const en = project.titleEN
  return (languageState.locale === 'th' ? th || en : en || th) || '-'
}

// Show at most 5 page buttons around the current page.
const visiblePages = computed(() => {
  const count = totalPages.value
  const start = Math.max(1, Math.min(page.value - 2, count - 4))
  const end = Math.min(count, start + 4)
  return Array.from({ length: end - start + 1 }, (_, i) => start + i)
})

async function loadArchive() {
  const seq = ++requestSeq
  loading.value = true
  errorMessage.value = ''

  try {
    const result = await archiveAPI.list({
      q: searchQuery.value.trim(),
      year: selectedYear.value,
      page: page.value,
      limit: PAGE_SIZE
    })
    if (seq !== requestSeq) return // a newer request superseded this one

    projects.value = result.data || []
    years.value = result.years || []
    total.value = result.pagination?.total ?? 0
    totalPages.value = result.pagination?.totalPages ?? 1

    // The requested page no longer exists (e.g. data changed): go to the last page.
    if (page.value > totalPages.value) {
      page.value = totalPages.value
      return loadArchive()
    }
  } catch {
    if (seq !== requestSeq) return
    projects.value = []
    total.value = 0
    totalPages.value = 1
    errorMessage.value = t('archiveLoadError')
  } finally {
    if (seq === requestSeq) loading.value = false
  }
}

function goToPage(n) {
  if (n < 1 || n > totalPages.value || n === page.value) return
  page.value = n
  loadArchive()
  window.scrollTo({ top: 0, behavior: 'smooth' })
}

function openAbstract(project) {
  selectedProject.value = project
  abstractDialog.value = true
}

async function openPaper(project) {
  notice.value = ''
  openingPaperId.value = project.id
  try {
    const blob = await archiveAPI.getPaperBlob(project.id)
    const objectUrl = URL.createObjectURL(blob)
    const opened = window.open(objectUrl, '_blank', 'noopener')

    if (!opened) {
      // Pop-up blocked: fall back to a normal download.
      const link = document.createElement('a')
      link.href = objectUrl
      link.download = `${displayTitle(project)}.pdf`
      document.body.appendChild(link)
      link.click()
      link.remove()
    }
    setTimeout(() => URL.revokeObjectURL(objectUrl), 60_000)
  } catch (error) {
    notice.value = t('archivePaperError')
  } finally {
    openingPaperId.value = ''
  }
}

// Search is debounced; changing a filter always returns to page 1.
watch(searchQuery, () => {
  clearTimeout(searchTimer)
  searchTimer = setTimeout(() => {
    page.value = 1
    loadArchive()
  }, SEARCH_DEBOUNCE_MS)
})

watch(selectedYear, () => {
  clearTimeout(searchTimer)
  page.value = 1
  loadArchive()
})

onMounted(() => {
  setTimeout(() => { isMounted.value = true }, 50)
  loadArchive()
})

onBeforeUnmount(() => {
  clearTimeout(searchTimer)
  requestSeq++ // ignore any in-flight response
})
</script>

<style scoped>
@import url('https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700;800&display=swap');

/* --- Base Layout --- */
.dashboard-wrapper {
  position: relative;
  min-height: 100vh;
  background: #f4f7ff;
  font-family: 'Plus Jakarta Sans', sans-serif;
  padding: 40px 24px 80px;
  overflow: hidden;
}

.container-content {
  position: relative;
  z-index: 10;
  max-width: 1200px;
  margin: 0 auto;
  opacity: 0;
  transform: translateY(20px);
  transition: all 0.7s cubic-bezier(0.25, 0.46, 0.45, 0.94);
}

.page-visible {
  opacity: 1;
  transform: translateY(0);
}

/* --- Animated Blobs --- */
.bg-mesh { position: fixed; inset: 0; z-index: 0; pointer-events: none; }
.blob { position: absolute; border-radius: 50%; filter: blur(90px); opacity: 0.45; animation: move 18s infinite alternate; }
.blob-1 { width: 600px; height: 600px; background: #c7d2fe; top: -100px; right: -50px; }
.blob-2 { width: 500px; height: 500px; background: #fecdd3; bottom: -80px; left: -80px; animation-delay: -5s; }
.blob-3 { width: 400px; height: 400px; background: #bbf7d0; top: 20%; left: 10%; animation-delay: -10s; }
@keyframes move { to { transform: translate(40px, 40px) scale(1.05); } }

/* --- Page Header & Back Button --- */
.page-header-row {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 14px;
  margin-bottom: 24px;
}

.btn-back {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 8px 16px;
  border-radius: 12px;
  background: rgba(255, 255, 255, 0.85);
  border: 1px solid #e2e8f0;
  color: #475569;
  font-size: 0.88rem;
  font-weight: 600;
  cursor: pointer;
  box-shadow: 0 2px 8px rgba(15, 23, 42, 0.04);
  transition: all 0.2s ease;
}

.btn-back:hover {
  background: #ffffff;
  color: #1e293b;
  border-color: #cbd5e1;
  transform: translateX(-2px);
}

.page-title {
  font-size: 2rem;
  font-weight: 800;
  color: #1e293b;
  margin-bottom: 0;
  letter-spacing: -0.5px;
}

/* --- Archive Card (Glassmorphism) --- */
.archive-card {
  background: rgba(255, 255, 255, 0.82);
  backdrop-filter: blur(20px);
  border-radius: 24px;
  padding: 32px;
  border: 1px solid rgba(255, 255, 255, 0.6);
  box-shadow: 0 10px 40px rgba(0, 0, 0, 0.03);
}

/* --- Filter Section --- */
.filter-header {
  display: flex;
  gap: 16px;
  margin-bottom: 32px;
}

.search-box {
  flex: 1;
  position: relative;
  display: flex;
  align-items: center;
}

.search-icon {
  position: absolute;
  left: 16px;
  color: #94a3b8;
}

.search-box input {
  width: 100%;
  padding: 12px 16px 12px 48px;
  background: white;
  border: 1px solid #e2e8f0;
  border-radius: 14px;
  font-size: 0.95rem;
  outline: none;
  transition: 0.2s;
}

.search-box input:focus {
  border-color: #4f46e5;
  box-shadow: 0 0 0 4px rgba(79, 70, 229, 0.05);
}

.year-select-wrap {
  position: relative;
  min-width: 260px;
  display: flex;
  align-items: center;
}

.custom-select {
  width: 100%;
  padding: 12px 16px;
  background: white;
  border: 1px solid #e2e8f0;
  border-radius: 14px;
  appearance: none;
  font-weight: 600;
  color: #64748b;
  outline: none;
  cursor: pointer;
}

.select-arrow {
  position: absolute;
  right: 14px;
  color: #94a3b8;
  pointer-events: none;
}

/* --- Table Styles --- */
.table-responsive {
  overflow-x: auto;
  margin-bottom: 24px;
}

.project-table {
  width: 100%;
  border-collapse: collapse;
}

.project-table th {
  padding: 16px;
  color: #64748b;
  font-size: 0.85rem;
  font-weight: 700;
  text-transform: capitalize;
  border-bottom: 1.5px solid #f1f5f9;
}

.project-table td {
  padding: 24px 16px;
  border-bottom: 1px solid #f8fafc;
  color: #334155;
  font-size: 0.92rem;
}

.project-title-cell { font-weight: 700; color: #1e293b !important; }
.year-cell, .advisor-cell { color: #64748b; }

/* --- Action Buttons --- */
.btn-group {
  display: flex;
  gap: 10px;
  justify-content: center;
}

.btn-archive {
  display: flex;
  align-items: center;
  padding: 8px 16px;
  border-radius: 10px;
  font-weight: 700;
  font-size: 0.8rem;
  transition: all 0.2s ease;
  cursor: pointer;
  background: transparent;
}

.btn-abstract {
  color: #8b5cf6;
  border: 1.5px solid #8b5cf6;
}

.btn-paper {
  color: #10b981;
  border: 1.5px solid #10b981;
}

.btn-abstract:hover { background: #f5f3ff; transform: translateY(-1px); }
.btn-paper:hover { background: #ecfdf5; transform: translateY(-1px); }

/* --- Pagination --- */
.pagination-container {
  display: flex;
  justify-content: flex-end;
  padding-top: 20px;
}

.pagination-wrap {
  display: flex;
  align-items: center;
  gap: 8px;
}

.page-arrow, .page-num {
  width: 36px;
  height: 36px;
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: 10px;
  border: 1px solid #e2e8f0;
  background: white;
  color: #64748b;
  font-weight: 600;
  font-size: 0.9rem;
  transition: 0.2s;
}

.page-num.active {
  background: #4f46e5;
  color: white;
  border-color: #4f46e5;
  box-shadow: 0 4px 12px rgba(79, 70, 229, 0.2);
}

.page-arrow:hover, .page-num:not(.active):hover {
  background: #f8fafc;
  border-color: #cbd5e1;
}

@media (max-width: 768px) {
  .filter-header { flex-direction: column; }
  .year-select-wrap { min-width: 100%; }
  .archive-card { padding: 20px; }
  .btn-group { flex-direction: column; align-items: stretch; }
}

/* Additional responsive refinements */
@media (max-width: 480px) {
  .dashboard-wrapper { padding: 18px 10px 36px; }
  .container-content { width: 100%; }
  .page-title { font-size: clamp(21px, 6vw, 27px); line-height: 1.3; }
  .archive-card { padding: 14px 11px; border-radius: 16px; }
  .filter-header { gap: 10px; }
  .search-box { width: 100%; min-width: 0; }
  .search-box input { min-width: 0; width: 100%; font-size: 13px; }
  .year-select-wrap { width: 100%; min-width: 0; }
  .custom-select { width: 100%; }
  .table-responsive { width: 100%; overflow-x: auto; -webkit-overflow-scrolling: touch; }
  .project-table { min-width: 680px; }
  .project-table th, .project-table td { white-space: nowrap; padding: 11px 10px; }
  .project-title-cell { white-space: normal; min-width: 170px; }
  .btn-group { gap: 7px; }
  .btn-archive { width: 100%; justify-content: center; }
  .pagination-container { overflow-x: auto; max-width: 100%; }
  .pagination-wrap { flex-wrap: nowrap; min-width: max-content; }
}

/* --- Data states --- */
.state-cell { text-align: center; color: #64748b; padding: 40px 16px !important; }
.is-loading { opacity: 0.55; transition: opacity 0.2s; }

.archive-alert {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 12px 16px;
  margin-bottom: 20px;
  border-radius: 12px;
  font-size: 0.9rem;
}
.archive-alert-info { background: #eef2ff; color: #3730a3; }
.archive-alert-error { background: #fef2f2; color: #b91c1c; }
.alert-close { margin-left: auto; color: inherit; display: flex; }
.btn-retry { margin-left: auto; font-weight: 700; text-decoration: underline; color: inherit; }

.btn-archive:disabled { opacity: 0.6; cursor: wait; transform: none; }
.page-arrow:disabled, .page-num:disabled { opacity: 0.45; cursor: not-allowed; }
.pagination-container { align-items: center; justify-content: space-between; }
.result-count { color: #94a3b8; font-size: 0.85rem; }

/* --- Abstract dialog --- */
.abstract-dialog { border-radius: 20px !important; font-family: 'Plus Jakarta Sans', sans-serif; }
.abstract-title { white-space: normal; font-weight: 800; color: #1e293b; padding-top: 24px; }
.abstract-meta { white-space: normal; padding-bottom: 12px; }
.abstract-body { padding-top: 20px !important; color: #334155; line-height: 1.7; white-space: pre-line; }
.abstract-heading { font-size: 0.85rem; text-transform: uppercase; letter-spacing: 0.04em; color: #8b5cf6; margin-bottom: 8px; }
</style>