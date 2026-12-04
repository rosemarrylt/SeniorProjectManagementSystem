<template>
  <v-container fluid class="archive-admin-page pa-5 pa-md-8">
    <div class="d-flex flex-wrap align-center justify-space-between ga-3 mb-6">
      <div class="d-flex align-center ga-3">
        <v-avatar color="blue-lighten-5" size="56">
          <v-icon icon="mdi-archive-outline" color="primary" size="28" />
        </v-avatar>
        <div>
          <h1 class="text-h4 font-weight-bold page-title">Project Archive Management</h1>
          <div class="text-body-2 text-medium-emphasis">
            Choose which completed projects are published to the public Project Archive.
          </div>
        </div>
      </div>
      <v-btn variant="tonal" color="primary" prepend-icon="mdi-refresh" :loading="loading" @click="load">Refresh</v-btn>
    </div>

    <v-alert v-if="error" type="error" variant="tonal" closable class="mb-4" @click:close="error = ''">{{ error }}</v-alert>

    <v-alert type="info" variant="tonal" density="compact" class="mb-4">
      Only projects whose Final Documentation has been fully evaluated and approved appear here.
      Published projects show their title, year, advisor, abstract, and full paper to everyone.
      Toggle the switch at any time to show or hide a project from the archive.
    </v-alert>

    <v-card rounded="xl" elevation="0" class="border">
      <v-card-text class="d-flex flex-wrap align-center ga-3">
        <v-text-field
          v-model="search"
          label="Search title or advisor"
          prepend-inner-icon="mdi-magnify"
          variant="outlined"
          density="compact"
          hide-details
          clearable
          class="search-field"
        />
        <v-select
          v-model="statusFilter"
          :items="statusFilters"
          label="Visibility"
          variant="outlined"
          density="compact"
          hide-details
          clearable
          class="filter-field"
        />
      </v-card-text>
      <v-divider />

      <v-data-table
        :headers="headers"
        :items="filteredItems"
        :loading="loading"
        item-value="id"
        :items-per-page="10"
      >
        <template #item.title="{ item }">
          <div class="font-weight-semibold">{{ item.titleEN || item.titleTH }}</div>
          <div v-if="item.titleEN && item.titleTH" class="text-caption text-medium-emphasis">{{ item.titleTH }}</div>
        </template>

        <template #item.term="{ item }">
          {{ item.year }}<span v-if="item.semester"> · Sem {{ item.semester }}</span>
        </template>

        <template #item.publishedAt="{ item }">
          {{ item.publishedAt ? formatDate(item.publishedAt) : '—' }}
        </template>

        <template #item.published="{ item }">
          <div class="d-flex justify-end align-center">
            <v-switch
              :model-value="item.published"
              color="success"
              density="compact"
              hide-details
              inset
              :loading="savingId === item.id"
              :disabled="!!savingId"
              @update:model-value="(val) => togglePublish(item, val)"
            >
              <template #label>
                <span
                  class="text-body-2 font-weight-medium ml-1"
                  :class="item.published ? 'text-success' : 'text-medium-emphasis'"
                  style="min-width: 52px;"
                >
                  {{ item.published ? 'Visible' : 'Hidden' }}
                </span>
              </template>
            </v-switch>
          </div>
        </template>

        <template #no-data>
          <div class="pa-8 text-center text-medium-emphasis">
            No projects are ready for the archive yet.
          </div>
        </template>
      </v-data-table>
    </v-card>

    <v-snackbar v-model="snackbar.show" :color="snackbar.color" timeout="3000" location="bottom right">
      {{ snackbar.text }}
      <template #actions>
        <v-btn variant="text" @click="snackbar.show = false">Close</v-btn>
      </template>
    </v-snackbar>
  </v-container>
</template>

<script setup>
import { computed, onMounted, ref } from 'vue'
import { archiveAPI } from '@/services/api'

const items = ref([])
const loading = ref(false)
const error = ref('')
const search = ref('')
const statusFilter = ref(null)
const savingId = ref('')

const snackbar = ref({
  show: false,
  text: '',
  color: 'success',
})

const statusFilters = [
  { title: 'Visible (Published)', value: 'published' },
  { title: 'Hidden (Not published)', value: 'unpublished' },
]

const headers = [
  { title: 'Project', key: 'title', sortable: false },
  { title: 'Academic Year', key: 'term', value: 'year' },
  { title: 'Advisor', key: 'advisor' },
  { title: 'Published On', key: 'publishedAt' },
  { title: 'Archive Visibility', key: 'published', align: 'end' },
]

const filteredItems = computed(() => {
  const q = (search.value || '').trim().toLowerCase()
  return items.value.filter((item) => {
    if (statusFilter.value === 'published' && !item.published) return false
    if (statusFilter.value === 'unpublished' && item.published) return false
    if (!q) return true
    return [item.titleEN, item.titleTH, item.advisor].some((text) => String(text || '').toLowerCase().includes(q))
  })
})

function formatDate(value) {
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return '—'
  return new Intl.DateTimeFormat('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }).format(date)
}

async function load() {
  loading.value = true
  error.value = ''
  try {
    const result = await archiveAPI.adminList()
    items.value = result.data || []
  } catch (err) {
    error.value = err.message || 'Unable to load archive projects.'
  } finally {
    loading.value = false
  }
}

async function togglePublish(item, publish) {
  savingId.value = item.id
  error.value = ''
  try {
    const result = await archiveAPI.setPublished(item.id, publish)
    item.published = result.data.published
    item.publishedAt = result.data.publishedAt
    snackbar.value = {
      show: true,
      text: publish ? `"${item.titleEN || item.titleTH}" is now visible in the archive.` : `"${item.titleEN || item.titleTH}" has been hidden from the archive.`,
      color: publish ? 'success' : 'grey-darken-3',
    }
  } catch (err) {
    error.value = err.message || 'Unable to update the archive.'
  } finally {
    savingId.value = ''
  }
}

onMounted(load)
</script>

<style scoped>
.archive-admin-page { max-width: 1280px; margin: 0 auto; }
.page-title { color: #1e293b; }
.search-field { max-width: 360px; min-width: 220px; }
.filter-field { max-width: 240px; min-width: 180px; }
</style>