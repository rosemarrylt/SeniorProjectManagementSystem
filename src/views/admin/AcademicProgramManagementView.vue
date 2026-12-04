<template>
  <v-container fluid class="pa-5 pa-md-8" style="min-height:100vh;background:#f3f6fc">
    <div class="d-flex flex-wrap align-center justify-space-between ga-4 mb-6">
      <div>
        <h1 class="text-h4 font-weight-bold" style="color:#1d3769">Academic Program Management</h1>
        <div class="text-medium-emphasis">Manage degree programs and the majors linked to each program</div>
      </div>
      <v-btn color="primary" prepend-icon="mdi-plus" @click="openProgramDialog">Add Degree Program</v-btn>
    </div>

    <v-alert v-if="error" type="error" variant="tonal" class="mb-4" closable @click:close="error=''">{{ error }}</v-alert>
    <v-alert v-if="success" type="success" variant="tonal" class="mb-4" closable @click:close="success=''">{{ success }}</v-alert>
    <v-alert type="info" variant="tonal" density="compact" class="mb-5">
      This catalog is the source of truth for degree programs and majors. Active majors are synchronized to Department Management and Student Import; project forms and detail pages read their labels from this catalog.
    </v-alert>

    <v-row>
      <v-col v-for="program in programs" :key="program._id" cols="12" lg="6">
        <v-card rounded="xl" elevation="0" class="pa-4" style="border:1px solid #e1e9f4">
          <div class="d-flex align-center justify-space-between ga-3 mb-2">
            <div>
              <div class="text-overline text-primary">{{ program.programCode }}</div>
              <div class="text-h6 font-weight-bold">{{ program.programName }}</div>
            </div>
            <v-chip :color="program.isActive ? 'success' : 'error'" variant="tonal">
              {{ program.isActive ? 'Active' : 'Inactive' }}
            </v-chip>
          </div>
          <div class="d-flex flex-wrap ga-2 mb-4">
            <v-btn size="small" variant="tonal" color="primary" prepend-icon="mdi-pencil" @click="openProgramDialog(program)">Edit</v-btn>
            <v-btn size="small" variant="tonal" :color="program.isActive ? 'error' : 'success'" @click="toggleProgram(program)">
              {{ program.isActive ? 'Deactivate' : 'Activate' }}
            </v-btn>
            <v-btn size="small" variant="tonal" color="primary" prepend-icon="mdi-plus" @click="openMajorDialog(program)">Add Major</v-btn>
          </div>
          <v-divider class="mb-3" />
          <div class="text-subtitle-2 font-weight-bold mb-2">Linked Majors ({{ program.majors?.length || 0 }})</div>
          <v-list v-if="program.majors?.length" density="compact" class="pa-0">
            <v-list-item v-for="major in program.majors" :key="major._id" class="px-0">
              <v-list-item-title>{{ major.majorName }}</v-list-item-title>
              <v-list-item-subtitle>{{ major.majorCode }}</v-list-item-subtitle>
              <template #append>
                <v-chip size="small" :color="major.isActive ? 'success' : 'error'" variant="tonal" class="mr-2">
                  {{ major.isActive ? 'Active' : 'Inactive' }}
                </v-chip>
                <v-btn size="small" variant="text" color="primary" @click="openEditMajorDialog(program, major)">Edit</v-btn>
                <v-btn size="small" variant="text" :color="major.isActive ? 'error' : 'success'" @click="toggleMajor(program, major)">
                  {{ major.isActive ? 'Disable' : 'Enable' }}
                </v-btn>
              </template>
            </v-list-item>
          </v-list>
          <div v-else class="text-medium-emphasis text-body-2 py-3">No majors added yet.</div>
        </v-card>
      </v-col>
    </v-row>

    <v-dialog v-model="programDialog" max-width="560">
      <v-card rounded="xl">
        <v-card-title>{{ editingProgram ? 'Edit Degree Program' : 'Add Degree Program' }}</v-card-title>
        <v-card-text>
          <v-text-field v-model="programForm.programCode" label="Program Code" placeholder="BENG" :disabled="!!editingProgram" />
          <v-text-field v-model="programForm.programName" label="Program Name" />
          <v-textarea v-model="programForm.description" label="Description (optional)" rows="2" />
        </v-card-text>
        <v-card-actions class="pa-4">
          <v-spacer />
          <v-btn variant="text" @click="programDialog=false">Cancel</v-btn>
          <v-btn color="primary" :loading="saving" @click="saveProgram">Save</v-btn>
        </v-card-actions>
      </v-card>
    </v-dialog>

    <v-dialog v-model="majorDialog" max-width="520">
      <v-card rounded="xl">
        <v-card-title>{{ editingMajor ? 'Edit Major' : `Add Major to ${selectedProgram?.programCode}` }}</v-card-title>
        <v-card-text>
          <v-text-field v-model="majorForm.majorCode" label="Major Code" placeholder="software_engineering" :disabled="!!editingMajor" />
          <v-text-field v-model="majorForm.majorName" label="Major Name" placeholder="Software Engineering" />
          <div class="text-caption text-medium-emphasis">This major is synchronized to Department Management and Student Import.</div>
        </v-card-text>
        <v-card-actions class="pa-4">
          <v-spacer />
          <v-btn variant="text" @click="majorDialog=false">Cancel</v-btn>
          <v-btn color="primary" :loading="saving" @click="saveMajor">{{ editingMajor ? 'Save Changes' : 'Add Major' }}</v-btn>
        </v-card-actions>
      </v-card>
    </v-dialog>
  </v-container>
</template>

<script setup>
import { onMounted, reactive, ref } from 'vue'
import { degreeProgramAPI } from '@/services/api'

const programs = ref([])
const error = ref('')
const success = ref('')
const saving = ref(false)
const programDialog = ref(false)
const majorDialog = ref(false)
const editingProgram = ref(null)
const selectedProgram = ref(null)
const editingMajor = ref(null)
const programForm = reactive({ programCode: '', programName: '', description: '' })
const majorForm = reactive({ majorCode: '', majorName: '' })

async function load() {
  try {
    const response = await degreeProgramAPI.getAll()
    programs.value = response.programs || []
  } catch (err) {
    error.value = err.message || 'Unable to load academic programs.'
  }
}
function openProgramDialog(program = null) {
  editingProgram.value = program
  Object.assign(programForm, program
    ? { programCode: program.programCode, programName: program.programName, description: program.description || '' }
    : { programCode: '', programName: '', description: '' })
  programDialog.value = true
}
async function saveProgram() {
  if (!programForm.programCode.trim() || !programForm.programName.trim()) {
    error.value = 'Program code and name are required.'
    return
  }
  saving.value = true
  error.value = ''
  try {
    if (editingProgram.value) {
      await degreeProgramAPI.update(editingProgram.value._id, { programName: programForm.programName, description: programForm.description })
    } else {
      await degreeProgramAPI.create({ ...programForm })
    }
    programDialog.value = false
    success.value = 'Degree program saved.'
    await load()
  } catch (err) {
    error.value = err.message || 'Unable to save degree program.'
  } finally {
    saving.value = false
  }
}
function openMajorDialog(program) {
  selectedProgram.value = program
  editingMajor.value = null
  Object.assign(majorForm, { majorCode: '', majorName: '' })
  majorDialog.value = true
}
function openEditMajorDialog(program, major) {
  selectedProgram.value = program
  editingMajor.value = major
  Object.assign(majorForm, { majorCode: major.majorCode, majorName: major.majorName })
  majorDialog.value = true
}
async function saveMajor() {
  if (!majorForm.majorCode.trim() || !majorForm.majorName.trim()) {
    error.value = 'Major code and name are required.'
    return
  }
  saving.value = true
  error.value = ''
  try {
    if (editingMajor.value) {
      await degreeProgramAPI.updateMajor(selectedProgram.value._id, editingMajor.value._id, { majorName: majorForm.majorName })
    } else {
      await degreeProgramAPI.addMajor(selectedProgram.value._id, { ...majorForm })
    }
    majorDialog.value = false
    success.value = editingMajor.value ? 'Major updated and synchronized.' : 'Major added and synchronized to Department Management.'
    await load()
  } catch (err) {
    error.value = err.message || 'Unable to add major.'
  } finally {
    saving.value = false
  }
}
async function toggleProgram(program) {
  try {
    await degreeProgramAPI.update(program._id, { isActive: !program.isActive })
    success.value = `${program.programName} ${program.isActive ? 'deactivated' : 'activated'}.`
    await load()
  } catch (err) {
    error.value = err.message || 'Unable to update degree program.'
  }
}
async function toggleMajor(program, major) {
  try {
    await degreeProgramAPI.updateMajor(program._id, major._id, { isActive: !major.isActive })
    success.value = `${major.majorName} ${major.isActive ? 'deactivated' : 'activated'}.`
    await load()
  } catch (err) {
    error.value = err.message || 'Unable to update major.'
  }
}
onMounted(load)
</script>
