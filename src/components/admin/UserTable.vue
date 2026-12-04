<template>
  <div class="pa-1">
    <div class="mb-5">
      <h2 class="text-h5 font-weight-bold text-grey-darken-4 mb-1">{{ title }}</h2>
      <p class="text-subtitle-2 text-grey-darken-1">{{ subtitle }}</p>
    </div>

    <div class="d-flex align-center flex-wrap mb-6">
      <v-text-field
        v-model="search"
        prepend-inner-icon="mdi-magnify"
        placeholder="Search ..."
        variant="outlined"
        density="compact"
        hide-details
        rounded="lg"
        class="bg-white mr-4 mb-3"
        style="max-width: 300px; min-width: 220px;"
      />

      <v-btn 
        v-if="columns.length === 2" 
        variant="outlined" 
        rounded="lg"
        color="grey-darken-2"
        class="text-capitalize font-weight-bold mr-4 mb-3 bg-white"
      >
        Academic Year: 2025
      </v-btn>

      <v-btn 
        variant="outlined" 
        rounded="lg"
        color="grey-darken-2" 
        prepend-icon="mdi-cloud-upload" 
        class="text-capitalize font-weight-bold mr-4 mb-3 bg-white"
        @click="$emit('import')"
      >
        Import Users
      </v-btn>

      <v-btn 
        variant="outlined" 
        color="primary" 
        rounded="lg"
        prepend-icon="mdi-file-document-outline"
        class="text-capitalize font-weight-bold mb-3 bg-white"
      >
        Download CSV template
      </v-btn>
    </div>

    <v-card class="elevation-1 rounded-xl border-0 overflow-hidden" theme="light">
      <v-card-title class="pa-5 pb-3 text-subtitle-1 font-weight-bold text-grey-darken-3">
        <v-icon start color="indigo-lighten-1" class="mr-2">mdi-format-list-bulleted</v-icon>
        {{ title.split(' ')[0] }} List
      </v-card-title>
      
      <v-divider></v-divider>

      <v-data-table
        :headers="headers"
        :items="filteredRows"
        :search="search"
        items-per-page="5"
        class="custom-table w-100"
      />
    </v-card>
  </div>
</template>

<script setup>
import { ref, computed } from 'vue'

const props = defineProps({
  title: String,
  subtitle: String,
  columns: Array,   // ['Student ID', 'Name'] หรือ ['Student ID', 'Name', 'School']
  rows: Array,
})

defineEmits(['import'])

const search = ref('')

const headers = computed(() =>
  props.columns.map(col => ({
    title: col,
    key: col.toLowerCase().replace(' ', '_'),
  }))
)

const filteredRows = computed(() =>
  props.rows.map(r => ({
    student_id: r.id,
    name: r.name,
    school: r.school ?? '',
  }))
)
</script>

<style scoped>
.custom-table :deep(th) {
  font-weight: 700 !important;
  color: #555 !important;
  background-color: #f8f9fa !important;
  text-transform: uppercase;
  font-size: 0.85rem;
  letter-spacing: 0.5px;
}
.custom-table :deep(td) {
  padding-top: 12px !important;
  padding-bottom: 12px !important;
  color: #424242;
}
.w-100 {
  width: 100% !important;
}
</style>