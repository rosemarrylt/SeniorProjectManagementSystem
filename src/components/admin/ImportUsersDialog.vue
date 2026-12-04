<template>
  <div>
    <v-dialog v-model="internalDialog" max-width="550" persistent transition="dialog-bottom-transition">
      <v-card class="rounded-xl pa-2 elevation-4">
        <v-card-title class="d-flex justify-space-between align-center pt-4 px-6">
          <div class="text-h5 font-weight-black text-grey-darken-4">
            Import {{ type === 'student' ? 'Students' : 'Instructors' }}
          </div>
          <v-btn icon="mdi-close" variant="text" color="grey-darken-1" @click="closeDialog" :disabled="isUploading"></v-btn>
        </v-card-title>
        
        <v-card-text class="px-6 pb-6 pt-2">
          <p class="text-body-2 text-grey-darken-1 mb-4">
            Upload a CSV file containing the {{ type }} list to grant them access to the system.
          </p>

          <div class="bg-indigo-lighten-5 rounded-lg pa-3 mb-6 border">
            <div class="d-flex align-start">
              <v-icon color="indigo-darken-2" class="mr-2 mt-1" size="small">mdi-information</v-icon>
              <div>
                <div class="text-subtitle-2 font-weight-bold text-indigo-darken-4">
                  Required Columns: {{ type === 'student' ? 'Student ID, Name' : 'Instructor ID, Name' }}
                </div>
                <div class="text-caption text-indigo-darken-2 mt-1">
                  Users on this list will be authorized to log in using their university email.
                </div>
              </div>
            </div>
          </div>

          <v-row>
            <v-col cols="12" sm="6">
              <v-select
                v-model="academicYear"
                :items="['2024', '2025', '2026', '2027']"
                label="Academic Year"
                variant="outlined"
                density="comfortable"
                hide-details
                class="mb-2"
              />
            </v-col>
            <v-col cols="12" sm="6">
              <v-select
                v-model="semester"
                :items="['1', '2', 'Summer']"
                label="Semester"
                variant="outlined"
                density="comfortable"
                hide-details
                class="mb-2"
              />
            </v-col>
          </v-row>

          <div
            class="drop-zone rounded-xl d-flex flex-column align-center justify-center pa-8 text-center mt-4"
            :class="{ 'dragging': isDragging, 'has-file': selectedFile }"
            @dragover.prevent="isDragging = true"
            @dragleave.prevent="isDragging = false"
            @drop.prevent="onDrop"
            @click="triggerFileInput"
          >
            <input ref="fileInput" type="file" accept=".csv" hidden @change="onFileSelect" />
            
            <v-icon :color="selectedFile ? 'success' : 'indigo-lighten-1'" size="56" class="mb-3">
              {{ selectedFile ? 'mdi-file-excel' : 'mdi-cloud-upload-outline' }}
            </v-icon>
            
            <template v-if="!selectedFile">
              <div class="text-subtitle-1 font-weight-bold text-grey-darken-3 mb-1">
                Drag & drop your file here
              </div>
              <div class="text-caption text-grey-darken-1">
                or <span class="text-indigo-accent-3 font-weight-bold cursor-pointer">browse file</span> from your computer
              </div>
              <div class="text-caption text-grey-lighten-1 mt-2">
                Supports: .csv (Max 5MB)
              </div>
            </template>
            
            <template v-else>
              <div class="text-subtitle-1 font-weight-bold text-success mb-1">
                {{ selectedFile.name }}
              </div>
              <div class="text-caption text-grey-darken-1 mb-4">
                {{ formatFileSize(selectedFile.size) }}
              </div>
              <v-btn size="small" variant="tonal" color="red-darken-1" class="text-capitalize font-weight-bold" @click.stop="clearFile">
                <v-icon start size="small">mdi-delete-outline</v-icon> Remove File
              </v-btn>
            </template>
          </div>

          <v-expand-transition>
            <div v-if="isUploading" class="mt-6">
              <div class="d-flex justify-space-between text-caption font-weight-bold text-indigo-darken-2 mb-2">
                <span>Processing data rows...</span>
                <span>{{ uploadProgress }}%</span>
              </div>
              <v-progress-linear
                v-model="uploadProgress"
                color="indigo-accent-3"
                height="8"
                rounded
                striped
              ></v-progress-linear>
            </div>
          </v-expand-transition>

        </v-card-text>

        <v-divider></v-divider>

        <v-card-actions class="pa-4 px-6 d-flex justify-end bg-grey-lighten-5 rounded-b-xl">
          <v-btn 
            variant="text" 
            color="grey-darken-2" 
            class="text-capitalize font-weight-bold px-4" 
            @click="closeDialog" 
            :disabled="isUploading"
          >
            Cancel
          </v-btn>
          <v-btn 
            color="indigo-accent-3" 
            variant="flat" 
            class="text-capitalize font-weight-bold px-6 ml-3" 
            :disabled="!selectedFile || !academicYear || !semester" 
            :loading="isUploading"
            @click="uploadFile"
          >
            Import Data
          </v-btn>
        </v-card-actions>
      </v-card>
    </v-dialog>

    <v-dialog v-model="showSuccess" max-width="400" persistent>
      <v-card class="pa-8 text-center rounded-xl border-0 elevation-10">
        <v-icon size="80" color="success" class="mb-4 mx-auto">mdi-check-circle</v-icon>
        <h3 class="text-h5 font-weight-black text-grey-darken-4 mb-2">Import Successful!</h3>
        <p class="text-body-2 text-grey-darken-1 mb-6">
          The whitelist has been successfully updated. Users can now log in using their university email.
        </p>
        <v-btn color="success" variant="flat" size="large" block rounded="lg" class="text-capitalize font-weight-bold" @click="finishImport">
          Done
        </v-btn>
      </v-card>
    </v-dialog>
  </div>
</template>

<script setup>
import { ref, computed, onMounted, watch } from 'vue'

const props = defineProps({
  modelValue: Boolean,
  type: {
    type: String,
    default: 'student'
  }
})

const emit = defineEmits(['update:modelValue', 'uploaded'])

const internalDialog = computed({
  get: () => props.modelValue,
  set: (val) => emit('update:modelValue', val)
})

const fileInput = ref(null)
const selectedFile = ref(null)
const isDragging = ref(false)
const isUploading = ref(false)
const uploadProgress = ref(0)
const showSuccess = ref(false)
const importedData = ref([])

// ตัวแปรสำหรับปีการศึกษาและเทอม
const academicYear = ref('')
const semester = ref('')

// ฟังก์ชันคำนวณปีการศึกษาและเทอมปัจจุบันแบบอัตโนมัติ
function calculateCurrentTerm() {
  const currentDate = new Date()
  const currentMonth = currentDate.getMonth() // 0 = ม.ค., 11 = ธ.ค.
  const currentYear = currentDate.getFullYear() // ได้ปี ค.ศ.

  if (currentMonth >= 7 && currentMonth <= 11) {
    // เดือน 7 (ส.ค.) ถึง 11 (ธ.ค.) -> เทอม 1 ของปีปัจจุบัน
    semester.value = '1'
    academicYear.value = currentYear.toString()
  } else if (currentMonth >= 0 && currentMonth <= 4) {
    // เดือน 0 (ม.ค.) ถึง 4 (พ.ค.) -> เทอม 2 ของปีที่แล้ว
    semester.value = '2'
    academicYear.value = (currentYear - 1).toString()
  } else {
    // เดือน 5 (มิ.ย.) ถึง 6 (ก.ค.) -> ซัมเมอร์ ของปีที่แล้ว
    semester.value = 'Summer'
    academicYear.value = (currentYear - 1).toString()
  }
}

// เมื่อเปิดกล่อง Dialog ขึ้นมา ให้คำนวณปีและเทอมล่าสุดรอไว้เลย
watch(internalDialog, (newVal) => {
  if (newVal) {
    calculateCurrentTerm()
  }
})

// หรือถ้าโหลด Component ปุ๊บ ก็ให้คำนวณไว้ก่อนเลยก็ได้
onMounted(() => {
  calculateCurrentTerm()
})

function triggerFileInput() {
  if (!selectedFile.value && !isUploading.value) fileInput.value.click()
}

function onFileSelect(e) {
  if (e.target.files.length > 0) selectedFile.value = e.target.files[0]
}

function onDrop(e) {
  isDragging.value = false
  if (e.dataTransfer.files.length > 0) selectedFile.value = e.dataTransfer.files[0]
}

function clearFile() {
  selectedFile.value = null
  if (fileInput.value) fileInput.value.value = ''
}

// ฟังก์ชันอ่านไฟล์ CSV และดึงเฉพาะ ID กับ Name
function parseCSV(text) {
  const lines = text.split('\n')
  const result = []
  
  for (const line of lines) {
    if (!line.trim()) continue; // ข้ามบรรทัดว่าง
    const cols = line.split(',').map(c => c.trim().replace(/(^"|"$)/g, ''))
    
    // หารหัสนักศึกษา (ตัวเลขล้วน 8-12 หลัก)
    const id = cols.find(c => /^\d{8,12}$/.test(c))
    
    if (id) {
      // สมมติว่าชื่อจะอยู่คอลัมน์ถัดจากรหัสเสมอ
      const idIndex = cols.indexOf(id)
      const name = cols[idIndex + 1] || 'Unknown Name'
      result.push({ id, name })
    }
  }
  return result
}

function uploadFile() {
  if (!selectedFile.value.name.endsWith('.csv')) {
    alert("Please upload a .csv file.")
    return;
  }

  isUploading.value = true
  uploadProgress.value = 0

  const reader = new FileReader()
  
  reader.onload = (e) => {
    const text = e.target.result
    importedData.value = parseCSV(text)
    
    // จำลองหลอดโหลดวิ่ง
    const interval = setInterval(() => {
      uploadProgress.value += 15
      if (uploadProgress.value >= 100) {
        uploadProgress.value = 100
        clearInterval(interval)
        
        setTimeout(() => {
          isUploading.value = false
          internalDialog.value = false
          showSuccess.value = true
        }, 400)
      }
    }, 150)
  }

  reader.readAsText(selectedFile.value)
}

function finishImport() {
  showSuccess.value = false
  emit('uploaded', importedData.value) // ส่งข้อมูลกลับไปให้หน้าหลัก
  clearFile()
}

function closeDialog() {
  internalDialog.value = false
  setTimeout(() => clearFile(), 300)
}

function formatFileSize(bytes) {
  if (bytes === 0) return '0 Bytes'
  const k = 1024
  const sizes = ['Bytes', 'KB', 'MB', 'GB']
  const i = Math.floor(Math.log(bytes) / Math.log(k))
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i]
}
</script>

<style scoped>
.drop-zone {
  border: 2px dashed #9FA8DA;
  background: #F8F9FA;
  transition: all 0.3s ease;
  cursor: pointer;
}
.drop-zone:hover {
  background: #F0F4C3;
  border-color: #5C6BC0;
}
.drop-zone.dragging {
  background: #E8EAF6;
  border-color: #3F51B5;
  transform: scale(1.02);
}
.drop-zone.has-file {
  background: #F1F8E9;
  border-color: #81C784;
  border-style: solid;
}
.cursor-pointer { cursor: pointer; }
.rounded-b-xl {
  border-bottom-left-radius: 24px !important;
  border-bottom-right-radius: 24px !important;
}
.border {
  border: 1px solid #C5CAE9 !important;
}
</style>