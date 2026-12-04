<template>
  <div class="stats-layout">
    <v-alert v-if="error" type="warning" variant="tonal" density="compact" class="mb-3">{{ error }}</v-alert>
    <div class="overview-grid">
      <v-card v-for="item in overviewStats" :key="item.label" class="overview-card" variant="flat">
        <div class="d-flex align-center justify-space-between mb-3"><span class="overview-label">{{ item.label }}</span><v-avatar :color="item.tint" size="38" rounded="lg"><v-icon :color="item.color" size="20">{{ item.icon }}</v-icon></v-avatar></div>
        <div class="d-flex align-baseline ga-2"><span class="overview-value">{{ item.value }}</span></div>
        <div class="overview-note">{{ item.note }}</div>
      </v-card>
    </div>
    <v-card class="phase-card mt-4" variant="flat">
      <div class="d-flex flex-wrap align-center justify-space-between ga-2 mb-5"><div><h2 class="text-subtitle-1 font-weight-bold">Projects by Current Phase</h2><p class="text-caption text-medium-emphasis">Based on each project’s currentPhase field · Academic Year {{ selectedYear }}</p></div><v-chip size="small" color="blue-lighten-5" class="text-blue-darken-2" variant="flat">5 Project Phases</v-chip></div>
      <div class="phase-grid"><div v-for="phase in phases" :key="phase.key" class="phase-item"><div class="d-flex align-center justify-space-between ga-2 mb-2"><span class="phase-label">{{ phase.label }}</span><span class="phase-count">{{ phase.current }}/{{ totalProjects }}</span></div><v-progress-linear :model-value="phase.percent" :color="phase.color" bg-color="grey-lighten-3" height="7" rounded/><div class="text-caption text-medium-emphasis text-right mt-1">{{ phase.percent }}% of projects</div></div></div>
    </v-card>
  </div>
</template>

<script setup>
import { computed, onMounted, ref, watch } from 'vue'
import { projectAPI } from '@/services/api'
const props = defineProps({ selectedYear: { type: [String, Number], default: '2026' } })
const projects = ref([])
const loading = ref(false)
const error = ref('')
const phases = ref([
  { key: 'proposal', label: 'Proposal', current: 0, percent: 0, color: '#3984d6' },
  { key: 'progress1', label: 'Progress 1', current: 0, percent: 0, color: '#7771d8' },
  { key: 'progress2', label: 'Progress 2', current: 0, percent: 0, color: '#e99a25' },
  { key: 'finalPresentation', label: 'Final Presentation', current: 0, percent: 0, color: '#579b42' },
  { key: 'finalDocumentation', label: 'Final Documentation', current: 0, percent: 0, color: '#dc5555' },
])
const totalProjects = computed(() => projects.value.length)
const studentCount = computed(() => new Set(projects.value.flatMap(p => [p.leader?._id, ...(p.members || []).filter(m => m.invitationStatus === 'accepted').map(m => m.user?._id)].filter(Boolean).map(String))).size)
const completedCount = computed(() => projects.value.filter(p => p.status === 'completed').length)
const evaluatingCount = computed(() => projects.value.filter(p => p.status === 'active').length)
const overviewStats = computed(() => [
  { label: 'Students in Projects', value: studentCount.value, note: 'Unique leaders and accepted members', icon: 'mdi-account-group-outline', color: '#2867b2', tint: '#e8f1ff' },
  { label: 'Projects', value: totalProjects.value, note: 'Projects in selected academic year', icon: 'mdi-folder-multiple-outline', color: '#2867b2', tint: '#e8f1ff' },
  { label: 'Active Projects', value: evaluatingCount.value, note: 'Projects currently in progress', icon: 'mdi-clipboard-text-clock-outline', color: '#b7791f', tint: '#fff4df' },
  { label: 'Completed Projects', value: completedCount.value, note: 'Projects marked completed', icon: 'mdi-check-circle-outline', color: '#2f855a', tint: '#e7f7ee' },
])
async function load() {
  loading.value = true; error.value = ''
  try {
    const response = await projectAPI.getAll()
    const all = Array.isArray(response?.data) ? response.data : Array.isArray(response) ? response : []
    projects.value = all.filter(p => String(p.academicYear ?? '') === String(props.selectedYear))
    phases.value = phases.value.map(phase => {
      const current = projects.value.filter(p => phaseOrder.indexOf(p.currentPhase) >= phaseOrder.indexOf(phase.key)).length
      return { ...phase, current, percent: totalProjects.value ? Math.round(current / totalProjects.value * 100) : 0 }
    })
  } catch (e) { error.value = e.message || 'Unable to load dashboard statistics.' }
  finally { loading.value = false }
}
const phaseOrder = ['proposal', 'progress1', 'progress2', 'finalPresentation', 'finalDocumentation']
onMounted(load)
watch(() => props.selectedYear, load)
</script>

<style scoped>
.stats-layout{display:flex;flex-direction:column;gap:0}.overview-grid{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:14px}.overview-card,.phase-card{border:1px solid rgba(255,255,255,.9);border-radius:18px;background:rgba(255,255,255,.9);backdrop-filter:blur(14px);box-shadow:0 4px 20px rgba(79,70,229,.05)!important}.overview-card{padding:19px 20px;min-height:142px}.overview-label{color:#64748b;font-size:13px;font-weight:600}.overview-value{color:#1e355b;font-size:30px;line-height:1.1;font-weight:750;letter-spacing:-.03em}.overview-note{color:#94a3b8;font-size:11px;margin-top:7px}.phase-card{padding:22px 24px}.phase-grid{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:22px}.phase-label{color:#475569;font-size:12px;font-weight:650}.phase-count{color:#1e355b;font-size:13px;font-weight:700;white-space:nowrap}@media(max-width:1050px){.overview-grid{grid-template-columns:repeat(2,minmax(0,1fr))}.phase-grid{grid-template-columns:repeat(2,minmax(0,1fr))}}@media(max-width:600px){.overview-grid,.phase-grid{grid-template-columns:1fr}.phase-card{padding:18px 16px}}
</style>
