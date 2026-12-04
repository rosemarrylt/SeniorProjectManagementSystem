<template>
  <div class="admin-dashboard">
    <!-- Exact animated background from InstructorDashboard & StudentDashboard -->
    <div class="bg-mesh" aria-hidden="true">
      <div class="blob blob-1"></div>
      <div class="blob blob-2"></div>
      <div class="blob blob-3"></div>
      <div class="blob blob-4"></div>
    </div>

    <main class="page">
      <!-- Welcome / Hero Header (Matching InstructorDashboard.vue) -->
      <section class="hero">
        <div>
          <p class="eyebrow">ADMINISTRATION WORKSPACE</p>
          <h1>Project Dashboard</h1>
          <p class="hero-subtitle">
            Overview of student progress, evaluations, and project submissions.
          </p>
        </div>

        <div class="hero-actions">
          <span class="account-role">
            <span class="role-dot"></span>
            System Administrator
          </span>

          <div class="year-select-wrapper">
            <v-select
              v-model="selectedYear"
              :items="academicYears"
              label="Academic Year"
              variant="outlined"
              density="compact"
              hide-details
              prepend-inner-icon="mdi-calendar-month-outline"
              class="year-filter"
            />
          </div>
        </div>
      </section>

      <!-- Summary Stats (Original component styled to match InstructorDashboard) -->
      <section class="stats-wrapper">
        <ProjectStats :selected-year="selectedYear" />
      </section>

      <!-- Main Projects Panel (Exact match to InstructorDashboard Assigned Projects) -->
      <section class="panel projects-panel">
        <div class="projects-heading">
          <div class="heading-title">
            <span class="heading-icon blue-icon">▱</span>
            <div>
              <h2>Projects</h2>
              <p>Browse and review submitted student projects.</p>
            </div>
          </div>
        </div>

        <!-- Original ProjectList component (keeps all Details / Scores / Proposal modals working) -->
        <div class="project-list-container">
          <ProjectList :selected-year="selectedYear" />
        </div>
      </section>

      <p class="footnote">
        Projects are shown for the selected academic year · Use filters inside the table to narrow down by department or semester
      </p>
    </main>
  </div>
</template>

<script setup>
import { computed, onMounted, ref } from 'vue'
import { projectAPI, academicTermAPI } from '@/services/api'
import ProjectStats from './ProjectStats.vue'
import ProjectList from './ProjectList.vue'

const selectedYear = ref(String(new Date().getFullYear()))
const projectYears = ref([])
const termYears = ref([])
const academicYears = computed(() => {
  const years = new Set([...projectYears.value, ...termYears.value].map(String))
  if (!years.size) years.add(String(new Date().getFullYear()))
  return [...years].sort((a, b) => Number(b) - Number(a))
})

onMounted(async () => {
  const results = await Promise.allSettled([projectAPI.getAll(), academicTermAPI.getAll()])
  if (results[0].status === 'fulfilled') {
    const rows = results[0].value?.data || []
    projectYears.value = rows.map(project => project.academicYear).filter(Boolean)
  }
  if (results[1].status === 'fulfilled') {
    termYears.value = (results[1].value?.terms || []).map(term => term.academicYear).filter(Boolean)
  }
  if (academicYears.value.length && !academicYears.value.includes(String(selectedYear.value))) {
    selectedYear.value = academicYears.value[0]
  }
})
</script>

<style scoped>
* { box-sizing: border-box; }

.admin-dashboard {
  position: relative;
  isolation: isolate;
  min-height: 100vh;
  overflow: hidden;
  background: #f8f8ff;
  color: #17233d;
  font-family: "Plus Jakarta Sans", Inter, "Segoe UI", sans-serif;
}

/* Exact background palette and animated mesh from InstructorDashboard.vue */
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

/* Hero Section */
.hero {
  display: flex;
  align-items: center;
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

.hero-actions {
  display: flex;
  align-items: center;
  gap: 12px;
  flex-wrap: wrap;
  justify-content: flex-end;
}

.account-role {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  border: 1px solid #dce5fa;
  border-radius: 999px;
  padding: 10px 14px;
  color: #365aab;
  background: #fff;
  font-size: 13px;
  font-weight: 700;
}

.role-dot {
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background: #4f7fe8;
}

.year-select-wrapper {
  width: 190px;
}

.year-filter :deep(.v-field) {
  background: #ffffff;
  border-radius: 10px;
  font-size: 14px;
  font-weight: 600;
  color: #17233d;
}

.year-filter :deep(.v-field__outline__start),
.year-filter :deep(.v-field__outline__notch),
.year-filter :deep(.v-field__outline__end) {
  border-color: #dce4f1 !important;
}

/* Stats Wrapper */
.stats-wrapper {
  margin-bottom: 20px;
}

.stats-wrapper :deep(.v-card) {
  border: 1px solid rgba(226, 233, 248, 0.9) !important;
  border-radius: 18px !important;
  box-shadow: 0 8px 24px rgba(36, 59, 104, 0.06) !important;
}

/* Main Projects Panel (Exact match to InstructorDashboard.vue) */
.panel {
  min-width: 0;
  padding: 20px;
  border: 1px solid #e4eaf5;
  border-radius: 18px;
  background: #fff;
  box-shadow: 0 8px 25px rgba(36, 59, 104, 0.06);
}

.projects-heading {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  margin-bottom: 16px;
}

.heading-title {
  display: flex;
  align-items: center;
  min-width: 0;
  gap: 11px;
}

.heading-icon {
  display: grid;
  flex: 0 0 38px;
  width: 38px;
  height: 38px;
  place-items: center;
  border-radius: 12px;
  font-size: 21px;
  font-weight: 800;
}

.blue-icon {
  color: #286ce5;
  background: #edf4ff;
}

h2 {
  margin: 0;
  color: #1b2b4a;
  font-size: 22px;
  font-weight: 800;
}

.heading-title p {
  margin: 4px 0 0;
  color: #8a97ad;
  font-size: 14px;
}

/* Restyle inner ProjectList cards/tables seamlessly into the panel */
.project-list-container {
  width: 100%;
  min-width: 0;
}

.project-list-container :deep(.v-card) {
  box-shadow: none !important;
  border: none !important;
  background: transparent !important;
  border-radius: 0 !important;
  padding: 0 !important;
  margin: 0 !important;
}

/* Filter inputs inside ProjectList */
.project-list-container :deep(.v-field) {
  border-radius: 9px !important;
  background: #ffffff !important;
}

.project-list-container :deep(.v-field__outline__start),
.project-list-container :deep(.v-field__outline__notch),
.project-list-container :deep(.v-field__outline__end) {
  border-color: #dce4f1 !important;
}

/* Table headers & rows inside ProjectList (Matching InstructorDashboard) */
.project-list-container :deep(.v-data-table),
.project-list-container :deep(.v-table) {
  width: 100%;
  background: transparent !important;
}

.project-list-container :deep(thead th) {
  background: #f7f9fe !important;
  color: #6f7e99 !important;
  font-size: 12px !important;
  font-weight: 800 !important;
  border-bottom: none !important;
  white-space: nowrap;
  padding: 12px 14px !important;
}

.project-list-container :deep(thead th:first-child) {
  border-radius: 9px 0 0 9px;
}

.project-list-container :deep(thead th:last-child) {
  border-radius: 0 9px 9px 0;
}

.project-list-container :deep(tbody td) {
  padding: 13px 14px !important;
  border-bottom: 1px solid #edf1f7 !important;
  color: #40506b !important;
  font-size: 14px !important;
}

.project-list-container :deep(tbody tr:hover td) {
  background: #fafcff !important;
}

.footnote {
  margin: 13px 2px 0;
  color: #8995a9;
  font-size: 12px;
}

@media (max-width: 700px) {
  .page {
    padding: 25px 14px 40px;
  }

  .hero {
    align-items: flex-start;
    flex-direction: column;
  }

  .hero-actions {
    width: 100%;
    justify-content: flex-start;
  }

  .year-select-wrapper {
    width: 100%;
  }

  .panel {
    padding: 15px;
  }

  .heading-title p {
    font-size: 13px;
  }
}
</style>