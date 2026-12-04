<template>
  <v-container fluid class="guidelines-page pa-5 pa-md-8">
    <div class="d-flex flex-wrap align-center justify-space-between ga-3 mb-6">
      <div class="d-flex align-center ga-3">
        <v-avatar color="blue-lighten-5" size="56"><v-icon icon="mdi-book-open-page-variant-outline" color="primary" size="28" /></v-avatar>
        <div><h1 class="text-h4 font-weight-bold page-title">Guidelines Management</h1><div class="text-body-2 text-medium-emphasis">Create and publish project guides, evaluation notes, templates and examples.</div></div>
      </div>
      <div class="d-flex ga-2"><v-btn variant="tonal" color="primary" prepend-icon="mdi-refresh" :loading="loading" @click="load">Refresh</v-btn><v-btn color="primary" prepend-icon="mdi-plus" @click="openCreate">Add Guideline</v-btn></div>
    </div>

    <v-alert v-if="error" type="error" variant="tonal" closable class="mb-4" @click:close="error = ''">{{ error }}</v-alert>
    <v-alert v-if="success" type="success" variant="tonal" closable class="mb-4" @click:close="success = ''">{{ success }}</v-alert>

    <v-card rounded="xl" elevation="0" class="border">
      <v-card-text class="d-flex flex-wrap align-center ga-3">
        <v-text-field v-model="search" label="Search guidelines" prepend-inner-icon="mdi-magnify" variant="outlined" density="compact" hide-details clearable class="search-field" />
        <v-select v-model="partFilter" :items="partFilters" label="Project Part" variant="outlined" density="compact" hide-details clearable class="filter-field" />
        <v-select v-model="publishedFilter" :items="publishFilters" label="Publication" variant="outlined" density="compact" hide-details clearable class="filter-field" />
      </v-card-text>
      <v-divider />
      <v-data-table :headers="headers" :items="filteredItems" :loading="loading" item-value="_id" :items-per-page="10">
        <template #item.title="{ item }"><div class="font-weight-semibold">{{ item.title }}</div><div class="text-caption text-medium-emphasis">{{ categoryLabel(item.category) }}</div></template>
        <template #item.projectPart="{ item }"><v-chip size="small" color="primary" variant="tonal">{{ partLabel(item.projectPart) }}</v-chip></template>
        <template #item.scope="{ item }"><span class="text-body-2">{{ item.academicYear || 'All years' }} · {{ item.semester ? `Sem ${item.semester}` : 'All semesters' }}</span></template>
        <template #item.isPublished="{ item }"><v-chip size="small" :color="item.isPublished ? 'success' : 'default'" variant="tonal">{{ item.isPublished ? 'Published' : 'Draft' }}</v-chip></template>
        <template #item.actions="{ item }"><div class="d-flex justify-end ga-1"><v-btn icon="mdi-pencil-outline" size="small" variant="text" aria-label="Edit" @click="openEdit(item)" /><v-btn icon="mdi-delete-outline" size="small" color="error" variant="text" aria-label="Delete" @click="remove(item)" /></div></template>
        <template #no-data><div class="pa-8 text-center text-medium-emphasis">No guideline content yet. Add your first section.</div></template>
      </v-data-table>
    </v-card>

    <v-dialog v-model="dialog" max-width="900" persistent scrollable>
      <v-card rounded="xl">
        <v-card-title class="pa-5">{{ editingId ? 'Edit Guideline' : 'Create Guideline' }}</v-card-title>
        <v-divider />
        <v-card-text class="pa-5">
          <v-form ref="formRef" @submit.prevent="save">
            <v-row>
              <v-col cols="12" md="8"><v-text-field v-model="form.title" label="Title" variant="outlined" :rules="[required]" /></v-col>
              <v-col cols="12" md="4"><v-select v-model="form.category" :items="categories" label="Category" variant="outlined" /></v-col>
              <v-col cols="12" md="4"><v-select v-model="form.projectPart" :items="parts" label="Project Part" variant="outlined" /></v-col>
              <v-col cols="12" md="4"><v-text-field v-model.number="form.academicYear" label="Academic Year (optional)" type="number" variant="outlined" clearable /></v-col>
              <v-col cols="12" md="4"><v-select v-model="form.semester" :items="semesters" label="Semester (optional)" variant="outlined" clearable /></v-col>
              <v-col cols="12"><v-textarea v-model="form.content" label="Guideline Content" variant="outlined" rows="8" auto-grow :rules="[required]" hint="Plain text is supported. Keep headings and numbered instructions in the content." persistent-hint /></v-col>
              <v-col cols="12" md="3"><v-text-field v-model.number="form.sortOrder" label="Display order" type="number" variant="outlined" /></v-col>
              <v-col cols="12" md="9" class="d-flex align-center"><v-switch v-model="form.isPublished" color="success" label="Publish this guideline" hide-details /></v-col>
            </v-row>
            <div class="d-flex align-center justify-space-between mb-2"><div class="text-subtitle-1 font-weight-bold">Templates & Resources</div><v-btn size="small" variant="tonal" color="primary" prepend-icon="mdi-plus" @click="addResource">Add link</v-btn></div>
            <v-row v-for="(resource, index) in form.resources" :key="index" class="align-center">
              <v-col cols="12" md="4"><v-text-field v-model="resource.title" label="Resource title" variant="outlined" density="compact" /></v-col>
              <v-col cols="12" md="6"><v-text-field v-model="resource.url" label="https://..." variant="outlined" density="compact" /></v-col>
              <v-col cols="9" md="1"><v-select v-model="resource.type" :items="resourceTypes" label="Type" variant="outlined" density="compact" /></v-col>
              <v-col cols="3" md="1"><v-btn icon="mdi-close" color="error" variant="text" @click="form.resources.splice(index, 1)" /></v-col>
            </v-row>
          </v-form>
        </v-card-text>
        <v-divider />
        <v-card-actions class="pa-4"><v-spacer /><v-btn variant="text" @click="dialog = false">Cancel</v-btn><v-btn color="primary" :loading="saving" @click="save">Save Guideline</v-btn></v-card-actions>
      </v-card>
    </v-dialog>
  </v-container>
</template>

<script setup>
import { computed, onMounted, reactive, ref } from 'vue'
import { guidelineAPI } from '@/services/api'

const loading = ref(false)
const saving = ref(false)
const dialog = ref(false)
const error = ref(''), success = ref(''), search = ref(''), partFilter = ref(null), publishedFilter = ref(null)
const items = ref([]), editingId = ref(null), formRef = ref(null)
const blank = () => ({ title: '', category: 'process', projectPart: 'both', academicYear: null, semester: null, content: '', resources: [], sortOrder: 0, isPublished: false })
const form = reactive(blank())
const required = value => !!String(value ?? '').trim() || 'Required'
const categories = [{ title: 'Introduction', value: 'introduction' }, { title: 'Process', value: 'process' }, { title: 'Evaluation', value: 'evaluation' }, { title: 'Templates', value: 'template' }, { title: 'Schedule', value: 'schedule' }, { title: 'FAQ', value: 'faq' }, { title: 'Other', value: 'other' }]
const parts = [{ title: 'Both Parts', value: 'both' }, { title: 'Part 1', value: 'part1' }, { title: 'Part 2', value: 'part2' }]
const partFilters = [{ title: 'Part 1', value: 'part1' }, { title: 'Part 2', value: 'part2' }, { title: 'Both Parts', value: 'both' }]
const semesters = [{ title: 'Semester 1', value: 1 }, { title: 'Semester 2', value: 2 }]
const publishFilters = [{ title: 'Published', value: 'true' }, { title: 'Draft', value: 'false' }]
const resourceTypes = [{ title: 'Template', value: 'template' }, { title: 'Example', value: 'example' }, { title: 'Reference', value: 'reference' }, { title: 'Other', value: 'other' }]
const headers = [{ title: 'Guideline', key: 'title' }, { title: 'Part', key: 'projectPart' }, { title: 'Academic scope', key: 'scope' }, { title: 'Status', key: 'isPublished' }, { title: 'Actions', key: 'actions', sortable: false, align: 'end' }]
const filteredItems = computed(() => items.value.filter(item => {
  const q = search.value.trim().toLowerCase()
  return (!q || `${item.title} ${item.content}`.toLowerCase().includes(q)) && (!partFilter.value || item.projectPart === partFilter.value || item.projectPart === 'both') && (publishedFilter.value === null || String(item.isPublished) === publishedFilter.value)
}))
const partLabel = value => value === 'part1' ? 'Part 1' : value === 'part2' ? 'Part 2' : 'Both'
const categoryLabel = value => categories.find(x => x.value === value)?.title || 'Other'
async function load() { loading.value = true; error.value = ''; try { const result = await guidelineAPI.getAdmin(); items.value = result.guidelines || [] } catch (e) { error.value = e.message || 'Unable to load guidelines.' } finally { loading.value = false } }
function openCreate() { editingId.value = null; Object.assign(form, blank()); dialog.value = true }
function openEdit(item) { editingId.value = item._id; Object.assign(form, blank(), JSON.parse(JSON.stringify(item))); dialog.value = true }
function addResource() { form.resources.push({ title: '', url: '', type: 'template' }) }
async function save() { const validation = await formRef.value?.validate(); if (validation && !validation.valid) return; saving.value = true; error.value = ''; success.value = ''; try { const payload = { ...form, academicYear: form.academicYear === '' ? null : form.academicYear, semester: form.semester || null }; if (editingId.value) await guidelineAPI.update(editingId.value, payload); else await guidelineAPI.create(payload); dialog.value = false; success.value = 'Guideline saved successfully.'; await load() } catch (e) { error.value = e.message || 'Unable to save guideline.' } finally { saving.value = false } }
async function remove(item) { if (!window.confirm(`Delete "${item.title}"? This cannot be undone.`)) return; error.value = ''; try { await guidelineAPI.remove(item._id); success.value = 'Guideline deleted.'; await load() } catch (e) { error.value = e.message || 'Unable to delete guideline.' } }
onMounted(load)
</script>

<style scoped>
.guidelines-page { min-height: 100vh; background: #f3f6fc; }
.page-title { color: #1d3769; }
.search-field { max-width: 420px; }
.filter-field { max-width: 220px; }
</style>
