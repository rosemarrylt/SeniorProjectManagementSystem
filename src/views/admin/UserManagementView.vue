<template>
  <v-container fluid class="user-management-page pa-4 pa-md-7">
    <!-- Animated Background -->
    <div class="bg-mesh">
      <div class="blob blob-1"></div>
      <div class="blob blob-2"></div>
      <div class="blob blob-3"></div>
      <div class="blob blob-4"></div>
    </div>

    <div class="page-inner">
      <!-- Page heading -->
      <div class="page-heading d-flex align-center ga-4 mb-6">
        <div class="heading-icon">
          <v-icon icon="mdi-account-group" size="26" />
        </div>
        <div>
          <h1 class="page-title">User Management</h1>
          <p class="page-subtitle">Manage student and university staff accounts, roles, and access to the system.</p>
        </div>
      </div>

      <!-- Feedback alerts -->
      <v-alert v-if="error" type="error" variant="tonal" rounded="lg" class="mb-4" closable @click:close="error = ''">
        {{ error }}
      </v-alert>
      <v-alert v-if="success" type="success" variant="tonal" rounded="lg" class="mb-4" closable @click:close="success = ''">
        {{ success }}
      </v-alert>

      <!-- Overview metric cards -->
      <v-row class="mb-6" dense>
        <v-col cols="12" sm="6" lg="3">
          <v-card class="metric-card metric-blue" rounded="xl" elevation="0">
            <div class="metric-icon icon-blue">
              <v-icon icon="mdi-account-group" size="26" />
            </div>
            <div class="metric-copy">
              <div class="metric-label">Total Users</div>
              <div class="metric-value-row">
                <span class="metric-value">{{ users.length.toLocaleString() }}</span>
              </div>
            </div>
          </v-card>
        </v-col>

        <v-col cols="12" sm="6" lg="3">
          <v-card class="metric-card metric-sky" rounded="xl" elevation="0">
            <div class="metric-icon icon-sky">
              <v-icon icon="mdi-school" size="26" />
            </div>
            <div class="metric-copy">
              <div class="metric-label">Students</div>
              <div class="metric-value-row">
                <span class="metric-value">{{ studentCount.toLocaleString() }}</span>
              </div>
            </div>
          </v-card>
        </v-col>

        <v-col cols="12" sm="6" lg="3">
          <v-card class="metric-card metric-purple" rounded="xl" elevation="0">
            <div class="metric-icon icon-purple">
              <v-icon icon="mdi-account" size="26" />
            </div>
            <div class="metric-copy">
              <div class="metric-label">Staff</div>
              <div class="metric-value-row">
                <span class="metric-value">{{ staffCount.toLocaleString() }}</span>
              </div>
            </div>
          </v-card>
        </v-col>

        <v-col cols="12" sm="6" lg="3">
          <v-card class="metric-card metric-red" rounded="xl" elevation="0">
            <div class="metric-icon icon-red">
              <v-icon icon="mdi-cancel" size="26" />
            </div>
            <div class="metric-copy">
              <div class="metric-label">Disabled Accounts</div>
              <div class="metric-value-row">
                <span class="metric-value">{{ disabledCount.toLocaleString() }}</span>
              </div>
            </div>
          </v-card>
        </v-col>
      </v-row>

      <!-- Segmented Tabs & Action Buttons Bar -->
      <div class="action-bar d-flex flex-wrap align-center justify-space-between ga-3 mb-4">
        <div class="segmented-tabs">
          <button
            type="button"
            class="seg-tab"
            :class="{ active: activeTab === 'student' }"
            @click="activeTab = 'student'"
          >
            <v-icon icon="mdi-school" size="19" />
            <span>Students ({{ studentCount.toLocaleString() }})</span>
          </button>
          <button
            type="button"
            class="seg-tab"
            :class="{ active: activeTab === 'staff' }"
            @click="activeTab = 'staff'"
          >
            <v-icon icon="mdi-account" size="19" />
            <span>Staff ({{ staffCount.toLocaleString() }})</span>
          </button>
        </div>

        <div class="toolbar-actions d-flex flex-wrap align-center ga-3">
          <template v-if="activeTab === 'student'">
            <v-btn
              class="btn-outline-blue"
              variant="outlined"
              rounded="lg"
              prepend-icon="mdi-download-outline"
              @click="downloadTemplate('student')"
            >
              Student Template
            </v-btn>
            <v-btn
              class="btn-solid-blue"
              color="#1565c0"
              rounded="lg"
              elevation="0"
              prepend-icon="mdi-upload-outline"
              :loading="parsing && importType === 'student'"
              @click="chooseImport('student')"
            >
              Import Students
            </v-btn>
            <div class="action-divider d-none d-sm-block" />
            <v-btn
              class="btn-solid-blue"
              color="#1565c0"
              rounded="lg"
              elevation="0"
              prepend-icon="mdi-plus"
              @click="openCreate('student')"
            >
              Add Student
            </v-btn>
          </template>

          <template v-else>
            <v-btn
              class="btn-outline-blue"
              variant="outlined"
              rounded="lg"
              prepend-icon="mdi-download-outline"
              @click="downloadTemplate('staff')"
            >
              Staff Template
            </v-btn>
            <v-btn
              class="btn-solid-blue"
              color="#1565c0"
              rounded="lg"
              elevation="0"
              prepend-icon="mdi-upload-outline"
              :loading="parsing && importType === 'staff'"
              @click="chooseImport('staff')"
            >
              Import Staff
            </v-btn>
            <div class="action-divider d-none d-sm-block" />
            <v-btn
              class="btn-solid-blue"
              color="#1565c0"
              rounded="lg"
              elevation="0"
              prepend-icon="mdi-plus"
              @click="openCreate('staff')"
            >
              Add Staff
            </v-btn>
          </template>

          <input ref="fileInput" type="file" accept=".xlsx,.xls,.csv" class="d-none" @change="handleFile" />
        </div>
      </div>

      <!-- Filter Card -->
      <v-card class="filter-card mb-4" rounded="xl" elevation="0">
        <!-- Student filters -->
        <div v-if="activeTab === 'student'" class="filter-grid">
          <div class="filter-item filter-search">
            <div class="filter-field-label invisible-label">Search</div>
            <v-text-field
              v-model="search"
              placeholder="Search by name, email or student ID"
              prepend-inner-icon="mdi-magnify"
              variant="outlined"
              density="compact"
              rounded="lg"
              hide-details
              clearable
            />
          </div>

          <div class="filter-item filter-dept">
            <div class="filter-field-label">Department</div>
            <v-select
              v-model="departmentFilter"
              :items="departmentSelectItems"
              item-title="title"
              item-value="value"
              variant="outlined"
              density="compact"
              rounded="lg"
              hide-details
            />
          </div>

          <div class="filter-item filter-sm">
            <div class="filter-field-label">Study Year</div>
            <v-select
              v-model="studyYearFilter"
              :items="studyYearSelectItems"
              item-title="title"
              item-value="value"
              variant="outlined"
              density="compact"
              rounded="lg"
              hide-details
            />
          </div>

          <div class="filter-item filter-sm">
            <div class="filter-field-label">Academic Year</div>
            <v-select
              v-model="academicYearFilter"
              :items="academicYearSelectItems"
              item-title="title"
              item-value="value"
              variant="outlined"
              density="compact"
              rounded="lg"
              hide-details
            />
          </div>

          <div class="filter-item filter-sm">
            <div class="filter-field-label">Semester</div>
            <v-select
              v-model="semesterFilter"
              :items="semesterSelectItems"
              item-title="title"
              item-value="value"
              variant="outlined"
              density="compact"
              rounded="lg"
              hide-details
            />
          </div>

          <div class="filter-item filter-refresh">
            <div class="filter-field-label invisible-label">Refresh</div>
            <v-btn
              class="btn-refresh"
              variant="flat"
              rounded="lg"
              prepend-icon="mdi-refresh"
              :loading="loading"
              @click="loadUsers"
            >
              Refresh
            </v-btn>
          </div>
        </div>

        <!-- Staff filters -->
        <div v-else class="filter-grid">
          <div class="filter-item filter-search-wide">
            <div class="filter-field-label invisible-label">Search</div>
            <v-text-field
              v-model="search"
              placeholder="Search by name, email or staff ID"
              prepend-inner-icon="mdi-magnify"
              variant="outlined"
              density="compact"
              rounded="lg"
              hide-details
              clearable
            />
          </div>

          <div class="filter-item filter-md">
            <div class="filter-field-label">Role</div>
            <v-select
              v-model="roleFilter"
              :items="staffRoleSelectItems"
              item-title="title"
              item-value="value"
              variant="outlined"
              density="compact"
              rounded="lg"
              hide-details
            />
          </div>

          <div class="filter-item filter-md">
            <div class="filter-field-label">Account Status</div>
            <v-select
              v-model="statusFilter"
              :items="statusSelectItems"
              item-title="title"
              item-value="value"
              variant="outlined"
              density="compact"
              rounded="lg"
              hide-details
            />
          </div>

          <div class="filter-item filter-refresh">
            <div class="filter-field-label invisible-label">Refresh</div>
            <v-btn
              class="btn-refresh"
              variant="flat"
              rounded="lg"
              prepend-icon="mdi-refresh"
              :loading="loading"
              @click="loadUsers"
            >
              Refresh
            </v-btn>
          </div>
        </div>
      </v-card>

      <!-- Data Table Card -->
      <v-card class="table-card" rounded="xl" elevation="0">
        <div class="table-wrap">
          <v-data-table
            v-model:page="page"
            v-model:items-per-page="itemsPerPage"
            :headers="activeHeaders"
            :items="filteredUsers"
            :loading="loading"
            item-value="_id"
            hide-default-footer
            class="users-table"
            hover
          >
            <template #item.studentId="{ item }">
              <span class="id-cell">{{ extractAccountId(item.email || item.studentId) || '—' }}</span>
            </template>

            <template #item.name="{ item }">
              <span class="name-text">{{ item.firstName }} {{ item.lastName }}</span>
            </template>

            <template #item.email="{ item }">
              <span class="email-text">{{ item.email }}</span>
            </template>

            <template #item.department="{ item }">
              <div v-if="activeTab === 'student' && item.department" class="dept-badge" :class="deptBadgeClass(item.department)">
                <span class="dept-code">{{ deptShortCode(item.department) }}</span>
                <span class="dept-name">{{ item.department }}</span>
              </div>
              <span v-else class="text-medium-emphasis">—</span>
            </template>
<template #item.role="{ item }">
              <v-chip size="small" color="primary" variant="tonal" class="text-capitalize font-weight-semibold">
                {{ item.role }}
              </v-chip>
            </template>

            <template #item.year="{ item }">
              <span class="center-cell">{{ activeTab === 'student' ? (item.year || '—') : '—' }}</span>
            </template>

            <template #item.academicYear="{ item }">
              <span class="center-cell">{{ item.academicYear || '—' }}</span>
            </template>

            <template #item.semester="{ item }">
              <span class="center-cell">{{ item.semester ? `Semester ${item.semester}` : '—' }}</span>
            </template>

            <template #item.isActive="{ item }">
              <span class="status-pill" :class="item.isActive ? 'status-active' : 'status-disabled'">
                <span class="status-dot" />
                {{ item.isActive ? 'Active' : 'Disabled' }}
              </span>
            </template>

            <template #item.actions="{ item }">
              <div class="d-flex align-center justify-center ga-1">
                <v-tooltip text="Edit user" location="top">
                  <template #activator="{ props }">
                    <v-btn
                      v-bind="props"
                      icon="mdi-pencil-outline"
                      size="x-small"
                      variant="text"
                      color="#475569"
                      @click="openDetail(item)"
                    />
                  </template>
                </v-tooltip>

                <v-tooltip text="View details" location="top">
                  <template #activator="{ props }">
                    <v-btn
                      v-bind="props"
                      icon="mdi-eye-outline"
                      size="x-small"
                      variant="text"
                      color="#475569"
                      @click="openDetail(item)"
                    />
                  </template>
                </v-tooltip>

                <v-menu location="bottom end">
                  <template #activator="{ props }">
                    <v-btn
                      v-bind="props"
                      icon="mdi-dots-vertical"
                      size="x-small"
                      variant="text"
                      color="#475569"
                    />
                  </template>
                  <v-list density="compact" rounded="lg" elevation="3">
                    <v-list-item
                      :prepend-icon="item.isActive ? 'mdi-account-cancel-outline' : 'mdi-account-check-outline'"
                      :title="item.isActive ? 'Disable Account' : 'Enable Account'"
                      :class="item.isActive ? 'text-error' : 'text-success'"
                      @click="toggleActive(item)"
                    />
                  </v-list>
                </v-menu>
              </div>
            </template>

            <template #no-data>
              <div class="empty-state">
                <v-icon icon="mdi-account-search-outline" size="38" color="grey" />
                <div class="font-weight-medium mt-2">No {{ activeTab === 'student' ? 'students' : 'staff' }} found</div>
                <div class="text-medium-emphasis text-body-2">Try changing your search or filters.</div>
              </div>
            </template>
          </v-data-table>
        </div>

        <!-- Custom Table Footer -->
        <div class="table-footer d-flex flex-wrap align-center justify-space-between ga-3">
          <div class="footer-summary">
            Showing {{ rangeStart }}–{{ rangeEnd }} of {{ filteredUsers.length.toLocaleString() }}
            {{ activeTab === 'student' ? 'students' : 'staff' }}
          </div>

          <div class="footer-controls d-flex flex-wrap align-center ga-4">
            <div class="d-flex align-center ga-2">
              <span class="rows-label">Rows per page:</span>
              <v-select
                v-model="itemsPerPage"
                :items="[10, 25, 50]"
                variant="outlined"
                density="compact"
                rounded="lg"
                hide-details
                class="rows-select"
              />
            </div>

            <div class="page-buttons d-flex align-center ga-1">
              <button
                type="button"
                class="page-nav-btn"
                :disabled="page <= 1"
                @click="page--"
              >
                <v-icon icon="mdi-chevron-left" size="18" />
              </button>

              <template v-for="(p, idx) in visiblePages" :key="idx">
                <span v-if="p === '...'" class="page-ellipsis">…</span>
                <button
                  v-else
                  type="button"
                  class="page-num-btn"
                  :class="{ active: page === p }"
                  @click="page = p"
                >
                  {{ p }}
                </button>
              </template>

              <button
                type="button"
                class="page-nav-btn"
                :disabled="page >= pageCount"
                @click="page++"
              >
                <v-icon icon="mdi-chevron-right" size="18" />
              </button>
            </div>
          </div>
        </div>
      </v-card>
    </div>

    <!-- Import preview dialog -->
    <v-dialog v-model="previewDialog" max-width="1150" persistent>
      <v-card rounded="xl">
        <v-card-title class="pa-5 d-flex align-center justify-space-between">
          <span>Import {{ importType === 'student' ? 'Students' : 'Staff' }} Preview</span>
          <v-chip color="info" variant="tonal">{{ previewRows.length }} rows</v-chip>
        </v-card-title>
        <v-card-text>
          <v-alert type="info" variant="tonal" class="mb-4">
            IDs are automatically extracted from the prefix before <strong>@lamduan.mfu.ac.th</strong>. Check the parsed rows below before confirming.
          </v-alert>
          <v-alert v-if="previewErrors.length" type="error" variant="tonal" class="mb-4">
            <div class="font-weight-bold mb-2">Please fix these rows:</div>
            <ul class="pl-5">
              <li v-for="(issue, index) in previewErrors" :key="index">{{ issue }}</li>
            </ul>
          </v-alert>
          <v-data-table :headers="activePreviewHeaders" :items="previewRows" :items-per-page="8" density="comfortable" />
        </v-card-text>
        <v-card-actions class="pa-5 pt-0">
          <v-spacer />
          <v-btn variant="text" @click="closePreview">Cancel</v-btn>
          <v-btn
            color="primary"
            :disabled="!previewRows.length || previewErrors.length > 0"
            :loading="importing"
            @click="confirmImport"
          >
            Confirm Import
          </v-btn>
        </v-card-actions>
      </v-card>
    </v-dialog>

    <!-- Add student / staff dialog -->
    <v-dialog v-model="dialog" max-width="650">
      <v-card rounded="xl">
        <v-card-title class="pa-5">{{ formType === 'student' ? 'Add Student' : 'Add Staff' }}</v-card-title>
        <v-card-text>
          <v-alert type="info" variant="tonal" class="mb-4">
            Add this person to the university allowlist before they sign in.
          </v-alert>
          <v-form ref="formRef" @submit.prevent="createUser">
            <v-row>
              <v-col cols="12" md="6">
                <v-text-field
                  v-model="form.studentId"
                  :label="formType === 'student' ? 'Student ID' : 'Staff ID (before @)'"
                  :placeholder="formType === 'student' ? '6531501027' : 'sudarat.jai'"
                  variant="outlined"
                  :rules="[required]"
                  @blur="syncIdAndEmail"
                />
              </v-col>
              <v-col cols="12" md="6">
                <v-select
                  v-if="formType === 'staff'"
                  v-model="form.role"
                  :items="staffRoleOptions"
                  label="Staff Role"
                  variant="outlined"
                />
                <v-text-field v-else model-value="student" label="Role" variant="outlined" readonly />
              </v-col>
              <v-col cols="12" md="6">
                <v-text-field v-model="form.firstName" label="First name" variant="outlined" :rules="[required]" />
              </v-col>
              <v-col cols="12" md="6">
                <v-text-field v-model="form.lastName" label="Last name" variant="outlined" :rules="[required]" />
              </v-col>
              <v-col cols="12">
                <v-text-field
                  v-model="form.email"
                  label="University email"
                  placeholder="name@lamduan.mfu.ac.th"
                  variant="outlined"
                  :rules="[required, emailRule]"
                  @blur="syncIdFromEmail"
                />
              </v-col>
              <v-col v-if="formType === 'student'" cols="12" md="6">
                <v-select
                  v-model="form.year"
                  :items="studyYearOptions"
                  label="Study Year"
                  variant="outlined"
                  clearable
                />
              </v-col>
              <v-col v-if="formType === 'student'" cols="12" md="6">
                <v-select
                  v-model="form.department"
                  :items="departmentOptions"
                  label="Department"
                  variant="outlined"
                  :rules="[required]"
                  hint="Manage department options in Department Management"
                  persistent-hint
                  clearable
                />
              </v-col>
              <v-col v-if="formType === 'student'" cols="12" md="6">
                <v-text-field
                  v-model.number="form.academicYear"
                  label="Academic Year (A.D.)"
                  type="number"
                  :min="2000"
                  :max="currentAcademicYear + 5"
                  :rules="[required, value => Number.isInteger(Number(value)) && Number(value) >= 2000 || 'Enter a valid Gregorian year, e.g. 2026']"
                />
              </v-col>
              <v-col v-if="formType === 'student'" cols="12" md="6">
                <v-select
                  v-model.number="form.semester"
                  :items="semesterOptionsFixed"
                  label="Semester"
                  variant="outlined"
                  :rules="[required]"
                />
              </v-col>
            </v-row>
            <div class="d-flex justify-end ga-2 mt-2">
              <v-btn variant="text" @click="dialog = false">Cancel</v-btn>
              <v-btn color="primary" type="submit" :loading="saving">Add to Allowlist</v-btn>
            </div>
          </v-form>
        </v-card-text>
      </v-card>
    </v-dialog>

    <!-- User detail preview dialog -->
    <v-dialog v-model="detailDialog" max-width="480">
      <v-card v-if="selectedUser" rounded="xl">
        <v-card-title class="pa-5 pb-3 d-flex align-center justify-space-between">
          <span>Account Details</span>
          <span class="status-pill" :class="selectedUser.isActive ? 'status-active' : 'status-disabled'">
            <span class="status-dot" />
            {{ selectedUser.isActive ? 'Active' : 'Disabled' }}
          </span>
        </v-card-title>
        <v-card-text class="pt-2">
          <v-list density="compact" class="bg-transparent">
            <v-list-item title="ID" :subtitle="extractAccountId(selectedUser.email || selectedUser.studentId) || '—'" />
            <v-list-item title="Full Name" :subtitle="`${selectedUser.firstName} ${selectedUser.lastName}`" />
            <v-list-item title="Email" :subtitle="selectedUser.email" />
            <v-list-item title="Role" :subtitle="selectedUser.role" />
            <v-list-item v-if="selectedUser.department" title="Department" :subtitle="selectedUser.department" />
            <v-list-item v-if="selectedUser.year" title="Study Year" :subtitle="`Year ${selectedUser.year}`" />
            <v-list-item v-if="selectedUser.academicYear" title="Academic Year" :subtitle="String(selectedUser.academicYear)" />
            <v-list-item v-if="selectedUser.semester" title="Semester" :subtitle="`Semester ${selectedUser.semester}`" />
          </v-list>
        </v-card-text>
        <v-card-actions class="pa-5 pt-0">
          <v-btn
            :color="selectedUser.isActive ? 'error' : 'success'"
            variant="tonal"
            @click="toggleActive(selectedUser); detailDialog = false"
          >
            {{ selectedUser.isActive ? 'Disable Account' : 'Enable Account' }}
          </v-btn>
          <v-spacer />
          <v-btn variant="text" @click="detailDialog = false">Close</v-btn>
        </v-card-actions>
      </v-card>
    </v-dialog>
  </v-container>
</template>

<script setup>
import { computed, onMounted, reactive, ref, watch } from 'vue'
import * as XLSX from 'xlsx'
import { adminUserAPI, departmentAPI } from '@/services/api'

const UNIVERSITY_DOMAIN = 'lamduan.mfu.ac.th'

const loading = ref(false)
const saving = ref(false)
const parsing = ref(false)
const importing = ref(false)
const error = ref('')
const success = ref('')
const users = ref([])
const departments = ref([])
const activeTab = ref('student')
const search = ref('')
const roleFilter = ref(null)
const statusFilter = ref(null)
const departmentFilter = ref(null)
const studyYearFilter = ref(null)
const academicYearFilter = ref(null)
const semesterFilter = ref(null)
const page = ref(1)
const itemsPerPage = ref(10)

const dialog = ref(false)
const detailDialog = ref(false)
const selectedUser = ref(null)
const previewDialog = ref(false)
const previewRows = ref([])
const previewErrors = ref([])
const fileInput = ref(null)
const formRef = ref(null)
const importType = ref('student')
const formType = ref('student')

const staffRoleOptions = ['advisor', 'committee', 'instructor', 'admin']
const studyYearOptions = [1, 2, 3, 4, 5, 6].map(value => ({ title: `Year ${value}`, value }))
const currentAcademicYear = new Date().getFullYear()
const semesterOptionsFixed = [{ title: 'Semester 1', value: 1 }, { title: 'Semester 2', value: 2 }]
const blankForm = () => ({ studentId: '', firstName: '', lastName: '', email: '', role: 'student', year: 1, department: '', academicYear: currentAcademicYear, semester: 1 })
const form = reactive(blankForm())
const required = value => !!String(value ?? '').trim() || 'Required'
const emailRule = value => /^[^\s@]+@lamduan\.mfu\.ac\.th$/i.test(value || '') || 'Use @lamduan.mfu.ac.th'

const studentUsers = computed(() => users.value.filter(user => user.role === 'student'))
const staffUsers = computed(() => users.value.filter(user => user.role !== 'student'))
const studentCount = computed(() => studentUsers.value.length)
const staffCount = computed(() => staffUsers.value.length)
const disabledCount = computed(() => users.value.filter(user => !user.isActive).length)

const departmentOptions = computed(() => departments.value.filter(department => department.isActive).map(department => department.departmentName).sort())
const academicYearOptions = computed(() => [...new Set([currentAcademicYear, ...studentUsers.value.map(user => Number(user.academicYear)).filter(year => Number.isInteger(year) && year >= 2000)])].sort((a, b) => b - a))

const departmentSelectItems = computed(() => [
  { title: 'All Departments', value: null },
  ...departmentOptions.value.map(d => ({ title: d, value: d })),
])
const studyYearSelectItems = computed(() => [
  { title: 'All', value: null },
  ...studyYearOptions,
])
const academicYearSelectItems = computed(() => [
  { title: 'All', value: null },
  ...academicYearOptions.value.map(y => ({ title: String(y), value: y })),
])
const semesterSelectItems = computed(() => [
  { title: 'All', value: null },
  ...semesterOptionsFixed,
])
const staffRoleSelectItems = computed(() => [
  { title: 'All Roles', value: null },
  ...staffRoleOptions.map(r => ({ title: r.charAt(0).toUpperCase() + r.slice(1), value: r })),
])
const statusSelectItems = [
  { title: 'All', value: null },
  { title: 'Active', value: 'active' },
  { title: 'Disabled', value: 'disabled' },
]

const activeHeaders = computed(() => activeTab.value === 'student'
  ? [
      { title: 'Student ID', key: 'studentId', minWidth: '125px' },
      { title: 'Name', key: 'name', minWidth: '190px' },
      { title: 'Email', key: 'email', minWidth: '235px' },
      { title: 'Department', key: 'department', minWidth: '215px' },
      { title: 'Study Year', key: 'year', align: 'center', width: '105px' },
      { title: 'Academic Year', key: 'academicYear', align: 'center', width: '125px' },
      { title: 'Semester', key: 'semester', align: 'center', width: '95px' },
      { title: 'Status', key: 'isActive', width: '115px' },
      { title: 'Actions', key: 'actions', sortable: false, align: 'center', width: '110px' },
    ]
  : [
      { title: 'Staff ID', key: 'studentId', minWidth: '140px' },
      { title: 'Name', key: 'name', minWidth: '190px' },
      { title: 'Email', key: 'email', minWidth: '240px' },
      { title: 'Role', key: 'role', minWidth: '130px' },
      { title: 'Status', key: 'isActive', width: '120px' },
      { title: 'Actions', key: 'actions', sortable: false, align: 'center', width: '110px' },
    ])

const activePreviewHeaders = computed(() => importType.value === 'student'
  ? [
      { title: 'Row', key: 'rowNumber', width: '70px' },
      { title: 'Student ID', key: 'studentId' },
      { title: 'First Name', key: 'firstName' },
      { title: 'Last Name', key: 'lastName' },
      { title: 'Email', key: 'email' },
      { title: 'Department', key: 'department' },
      { title: 'Year', key: 'year', width: '75px' },
      { title: 'Academic Year', key: 'academicYear', width: '120px' },
      { title: 'Semester', key: 'semester', width: '95px' },
    ]
  : [
      { title: 'Row', key: 'rowNumber', width: '70px' },
      { title: 'Staff ID', key: 'studentId' },
      { title: 'First Name', key: 'firstName' },
      { title: 'Last Name', key: 'lastName' },
      { title: 'Email', key: 'email' },
      { title: 'Role', key: 'role' },
    ])

const filteredUsers = computed(() => {
  const source = activeTab.value === 'student' ? studentUsers.value : staffUsers.value
  const query = (search.value || '').trim().toLowerCase()
  return source.filter(user => {
    const matchesSearch = !query || [user.studentId, user.firstName, user.lastName, user.email]
      .some(value => String(value || '').toLowerCase().includes(query))
    const matchesRole = activeTab.value === 'student' || !roleFilter.value || user.role === roleFilter.value
    const matchesStatus = activeTab.value === 'student' || !statusFilter.value ||
      (statusFilter.value === 'active' ? !!user.isActive : !user.isActive)
    const matchesDepartment = activeTab.value === 'staff' || !departmentFilter.value || user.department === departmentFilter.value
    const matchesStudyYear = activeTab.value === 'staff' || studyYearFilter.value === null ||
      Number(user.year) === Number(studyYearFilter.value)
    const matchesAcademicYear = activeTab.value === 'staff' || !academicYearFilter.value ||
      String(user.academicYear) === String(academicYearFilter.value)
    const matchesSemester = activeTab.value === 'staff' || !semesterFilter.value ||
      String(user.semester) === String(semesterFilter.value)
    return matchesSearch && matchesRole && matchesStatus && matchesDepartment &&
      matchesStudyYear && matchesAcademicYear && matchesSemester
  })
})

const pageCount = computed(() => Math.max(1, Math.ceil(filteredUsers.value.length / itemsPerPage.value)))
const rangeStart = computed(() => filteredUsers.value.length === 0 ? 0 : (page.value - 1) * itemsPerPage.value + 1)
const rangeEnd = computed(() => Math.min(filteredUsers.value.length, page.value * itemsPerPage.value))

const visiblePages = computed(() => {
  const total = pageCount.value
  const current = page.value
  if (total <= 7) return Array.from({ length: total }, (_, i) => i + 1)
  if (current <= 4) return [1, 2, 3, 4, 5, '...', total]
  if (current >= total - 3) return [1, '...', total - 4, total - 3, total - 2, total - 1, total]
  return [1, '...', current - 1, current, current + 1, '...', total]
})

watch(activeTab, () => {
  search.value = ''
  roleFilter.value = null
  statusFilter.value = null
  page.value = 1
  resetStudentFilters()
})

watch([search, roleFilter, statusFilter, departmentFilter, studyYearFilter, academicYearFilter, semesterFilter, itemsPerPage], () => {
  page.value = 1
})

function resetStudentFilters() {
  departmentFilter.value = null
  studyYearFilter.value = null
  academicYearFilter.value = null
  semesterFilter.value = null
}

/**
 * Extract the ID / username before '@'
 * e.g. "6531501027@lamduan.mfu.ac.th" -> "6531501027"
 *      "sudarat.jai@lamduan.mfu.ac.th" -> "sudarat.jai"
 */
function extractAccountId(rawValue) {
  const cleaned = String(rawValue || '').trim()
  if (!cleaned) return ''
  if (cleaned.includes('@')) {
    return cleaned.split('@')[0].trim()
  }
  return cleaned
}

/**
 * Build full @lamduan.mfu.ac.th email from either ID or partial email
 */
function buildUniversityEmail(rawEmail, fallbackId) {
  const emailText = String(rawEmail || '').trim().toLowerCase()
  if (emailText) {
    if (emailText.includes('@')) return emailText
    return `${emailText}@${UNIVERSITY_DOMAIN}`
  }
  const idPart = extractAccountId(fallbackId).toLowerCase()
  return idPart ? `${idPart}@${UNIVERSITY_DOMAIN}` : ''
}

/**
 * Strip honorifics (Mr., Miss, Ms., Mrs., Dr., Asst. Prof., etc.) and split into firstName & lastName
 */
function splitFullName(rawName) {
  let cleaned = String(rawName || '').trim().replace(/\s+/g, ' ')
  if (!cleaned) return { firstName: '', lastName: '' }

  // Remove common academic / title prefixes iteratively
  const titleRegex = /^(?:assistant\s+professor|associate\s+professor|professor|asst\.?\s*prof\.?|assoc\.?\s*prof\.?|prof\.?|dr\.?|mr\.?|mrs\.?|ms\.?|miss|นางสาว|นาง|นาย|ดร\.?|ผศ\.?|รศ\.?|ศ\.?)\s+/i
  while (titleRegex.test(cleaned)) {
    cleaned = cleaned.replace(titleRegex, '').trim()
  }

  const parts = cleaned.split(' ').filter(Boolean)
  if (parts.length === 0) return { firstName: '', lastName: '' }
  if (parts.length === 1) return { firstName: parts[0], lastName: '' }
  return {
    firstName: parts[0],
    lastName: parts.slice(1).join(' ')
  }
}

/**
 * Infer study year (1-8) from 10-digit student ID prefix (e.g., 6531501027 -> entry BE 2565 -> AD 2022)
 */
function inferStudyYearFromStudentId(studentId, targetAcademicYear) {
  const match = String(studentId || '').match(/^(\d{2})\d{8}$/)
  if (!match) return null
  const entryYearAD = 1957 + Number(match[1]) // 2500 + YY - 543 = 1957 + YY
  const yearLevel = Number(targetAcademicYear) - entryYearAD + 1
  if (yearLevel >= 1 && yearLevel <= 8) return yearLevel
  return null
}

function syncIdAndEmail() {
  const extracted = extractAccountId(form.studentId)
  if (extracted) {
    form.studentId = extracted
    if (!form.email) {
      form.email = `${extracted.toLowerCase()}@${UNIVERSITY_DOMAIN}`
    }
  }
}

function syncIdFromEmail() {
  if (!form.email) return
  if (!form.email.includes('@')) {
    form.email = `${form.email.trim().toLowerCase()}@${UNIVERSITY_DOMAIN}`
  }
  if (!form.studentId) {
    form.studentId = extractAccountId(form.email)
  }
}

function deptShortCode(department) {
  const words = String(department || '').trim().split(/\s+/)
  if (words.length >= 2) return (words[0][0] + words[1][0]).toUpperCase()
  return String(department || '').slice(0, 2).toUpperCase()
}

function deptBadgeClass(department) {
  const name = String(department || '').toLowerCase()
  if (name.includes('software')) return 'dept-purple'
  if (name.includes('information') || name.includes('it')) return 'dept-teal'
  return 'dept-blue'
}

function openDetail(user) {
  selectedUser.value = user
  detailDialog.value = true
}

async function loadUsers() {
  loading.value = true
  error.value = ''
  try {
    const departmentResult = await departmentAPI.getAll()
    departments.value = departmentResult.departments || []
    const result = await adminUserAPI.getAll()
    users.value = result.users || []
  } catch (err) {
    error.value = err.message || 'Unable to load users.'
  } finally {
    loading.value = false
  }
}

function chooseImport(type) {
  importType.value = type
  if (fileInput.value) {
    fileInput.value.value = ''
    fileInput.value.click()
  }
}

function downloadTemplate(type) {
  // Put the two supplied MFU-format workbooks in: public/templates/
  const fileName = type === 'student'
    ? 'Student_Import_Template_MFU.xlsx'
    : 'Staff_Import_Template_MFU.xlsx'

  const link = document.createElement('a')
  link.href = `/templates/${fileName}`
  link.download = fileName
  document.body.appendChild(link)
  link.click()
  link.remove()
}

function normalizeHeader(value) {
  return String(value || '').toLowerCase().replace(/[^a-z0-9]/g, '')
}

function detectMetadataFromBanner(matrix, headerRowIndex) {
  let detectedAcademicYear = currentAcademicYear
  let detectedSemester = 1

  for (let r = 0; r < headerRowIndex; r++) {
    const line = (matrix[r] || []).join(' ')
    const yearMatch = line.match(/Academic\s*Year\s*[:\-]?\s*(20\d{2})/i)
    if (yearMatch) detectedAcademicYear = Number(yearMatch[1])

    if (/Second\s*Semester|Semester\s*[:\-]?\s*2/i.test(line)) {
      detectedSemester = 2
    } else if (/First\s*Semester|Semester\s*[:\-]?\s*1/i.test(line)) {
      detectedSemester = 1
    }
  }

  return { detectedAcademicYear, detectedSemester }
}

async function handleFile(event) {
  const file = event.target.files?.[0]
  event.target.value = ''
  if (!file) return
  parsing.value = true
  error.value = ''
  success.value = ''

  try {
    const workbook = XLSX.read(await file.arrayBuffer(), { type: 'array' })
    const sheet = workbook.Sheets[workbook.SheetNames[0]]
    const matrix = XLSX.utils.sheet_to_json(sheet, { header: 1, defval: '', raw: false })
    if (matrix.length < 2) throw new Error('The selected file has no data rows.')

    const aliases = {
      studentId: importType.value === 'student'
        ? ['studentid', 'studentcode', 'id']
        : ['staffid', 'staffcode', 'employeeid', 'instructorid', 'id'],
      firstName: ['firstname'],
      lastName: ['lastname'],
      fullName: ['studentname', 'staffname', 'instructorname', 'fullname', 'name'],
      email: ['email', 'universityemail', 'mail'],
      department: ['department', 'major', 'school', 'program'],
      role: ['role', 'staffrole'],
      year: ['studyyear', 'year'],
      academicYear: ['academicyear'],
      semester: ['semester'],
    }

    // Automatically locate the header row (supports both standard template at row 0 and MFU REG lists where header is lower down)
    let headerRowIndex = -1
    let indexes = {}

    for (let r = 0; r < Math.min(matrix.length, 25); r++) {
      const normalizedRow = (matrix[r] || []).map(normalizeHeader)
      const candidateIndexes = Object.fromEntries(
        Object.entries(aliases).map(([key, names]) => [
          key,
          normalizedRow.findIndex(header => names.includes(header))
        ])
      )

      const hasIdOrEmail = candidateIndexes.studentId >= 0 || candidateIndexes.email >= 0
      const hasName = (candidateIndexes.firstName >= 0 && candidateIndexes.lastName >= 0) || candidateIndexes.fullName >= 0

      if (hasIdOrEmail && hasName) {
        headerRowIndex = r
        indexes = candidateIndexes
        break
      }
    }

    if (headerRowIndex < 0) {
      throw new Error(
        importType.value === 'student'
          ? 'Could not detect Student columns. Use the MFU headers Student Code, Student Name and Major, or Student_ID / First_Name / Last_Name / Email / Department.'
          : 'Could not detect Staff columns. Use Staff ID, Staff Name and Role, or Staff_ID / First_Name / Last_Name / Email / Role.'
      )
    }

    const { detectedAcademicYear, detectedSemester } = detectMetadataFromBanner(matrix, headerRowIndex)

    // Skip sub-header row if present (e.g., REG sheet week numbers row)
    let dataStartRow = headerRowIndex + 1
    if (dataStartRow < matrix.length) {
      const nextRow = matrix[dataStartRow] || []
      const idCell = indexes.studentId >= 0 ? String(nextRow[indexes.studentId] ?? '').trim() : ''
      const nameCell = indexes.fullName >= 0
        ? String(nextRow[indexes.fullName] ?? '').trim()
        : (indexes.firstName >= 0 ? String(nextRow[indexes.firstName] ?? '').trim() : '')
      if (!idCell && !nameCell) {
        dataStartRow += 1
      }
    }

    const activeDeptMap = new Map()
    departments.value.filter(dep => dep.isActive).forEach(dep => {
      activeDeptMap.set(String(dep.departmentName).trim().toLowerCase(), dep.departmentName)
      if (dep.departmentCode) {
        activeDeptMap.set(String(dep.departmentCode).trim().toLowerCase(), dep.departmentName)
      }
    })

    const rows = matrix.slice(dataStartRow).map((cells, index) => {
      const rawIdCell = indexes.studentId >= 0 ? String(cells[indexes.studentId] ?? '').trim() : ''
      const rawEmailCell = indexes.email >= 0 ? String(cells[indexes.email] ?? '').trim() : ''

      // Extract ID before '@' (e.g., "6531501027@lamduan.mfu.ac.th" -> "6531501027" or "name@lamduan.mfu.ac.th" -> "name")
      const extractedId = extractAccountId(rawIdCell || rawEmailCell)
      const fullEmail = buildUniversityEmail(rawEmailCell || (rawIdCell.includes('@') ? rawIdCell : ''), extractedId)

      let firstName = indexes.firstName >= 0 ? String(cells[indexes.firstName] ?? '').trim() : ''
      let lastName = indexes.lastName >= 0 ? String(cells[indexes.lastName] ?? '').trim() : ''

      if ((!firstName || !lastName) && indexes.fullName >= 0) {
        const parsedName = splitFullName(cells[indexes.fullName])
        if (!firstName) firstName = parsedName.firstName
        if (!lastName) lastName = parsedName.lastName
      }

      const rawDept = importType.value === 'student' && indexes.department >= 0
        ? String(cells[indexes.department] ?? '').trim()
        : ''
      const matchedDept = activeDeptMap.get(rawDept.toLowerCase()) || rawDept

      const academicYear = importType.value === 'student' && indexes.academicYear >= 0 && String(cells[indexes.academicYear] ?? '').trim() !== ''
        ? Number(cells[indexes.academicYear])
        : detectedAcademicYear

      const semester = importType.value === 'student' && indexes.semester >= 0 && String(cells[indexes.semester] ?? '').trim() !== ''
        ? Number(cells[indexes.semester])
        : detectedSemester

      let year = importType.value === 'student' && indexes.year >= 0 && String(cells[indexes.year] ?? '').trim() !== ''
        ? Number(cells[indexes.year])
        : null

      if (importType.value === 'student' && year === null && extractedId) {
        year = inferStudyYearFromStudentId(extractedId, academicYear)
      }

      const roleValue = importType.value === 'student'
        ? 'student'
        : (indexes.role >= 0
            ? String(cells[indexes.role] ?? '').trim().toLowerCase()
            : '')

      return {
        rowNumber: dataStartRow + index + 1,
        studentId: extractedId,
        firstName,
        lastName,
        email: fullEmail,
        department: matchedDept,
        role: roleValue,
        year,
        academicYear,
        semester,
      }
    }).filter(row => row.studentId || row.firstName || row.lastName || row.email)

    if (!rows.length) throw new Error('No data rows found in the selected file.')

    const issues = []
    const ids = new Set()
    const emails = new Set()

    rows.forEach(row => {
      const label = `Row ${row.rowNumber}`
      if (!row.studentId || !row.firstName || !row.lastName || !row.email) {
        issues.push(`${label}: ID, first name, last name and email are required.`)
      }
      if (importType.value === 'student' && !row.department) {
        issues.push(`${label}: Department / Major is required.`)
      }
      if (!/^[^\s@]+@lamduan\.mfu\.ac\.th$/i.test(row.email)) {
        issues.push(`${label}: email must end with @lamduan.mfu.ac.th.`)
      }
      if (importType.value === 'staff' && !row.role) {
        issues.push(`${label}: Role is required. Use advisor, instructor, committee or admin.`)
      } else if (importType.value === 'staff' && !staffRoleOptions.includes(row.role)) {
        issues.push(`${label}: role must be advisor, instructor, committee or admin.`)
      }
      if (importType.value === 'student' && row.year != null && (!Number.isInteger(row.year) || row.year < 1 || row.year > 8)) {
        issues.push(`${label}: Study_Year must be a whole number from 1 to 8.`)
      }
      if (importType.value === 'student' && (!Number.isInteger(row.academicYear) || row.academicYear < 2000 || row.academicYear > currentAcademicYear + 5)) {
        issues.push(`${label}: Academic_Year must be a valid Gregorian year, e.g. ${currentAcademicYear}.`)
      }
      if (importType.value === 'student' && ![1, 2].includes(row.semester)) {
        issues.push(`${label}: Semester must be 1 or 2.`)
      }
      if (row.studentId && ids.has(row.studentId)) {
        issues.push(`${label}: duplicate ID (${row.studentId}) in this file.`)
      }
      if (row.email && emails.has(row.email)) {
        issues.push(`${label}: duplicate email (${row.email}) in this file.`)
      }
      if (row.studentId) ids.add(row.studentId)
      if (row.email) emails.add(row.email)
    })

    const activeDepartmentNames = new Set(departmentOptions.value.map(name => name.toLowerCase()))
    const activeDepartmentCodes = new Set(departments.value.filter(dep => dep.isActive).map(dep => String(dep.departmentCode).toLowerCase()))
    if (importType.value === 'student') {
      rows.forEach(row => {
        const value = row.department.toLowerCase()
        if (row.department && !activeDepartmentNames.has(value) && !activeDepartmentCodes.has(value)) {
          issues.push(`Row ${row.rowNumber}: Department "${row.department}" does not exist or is inactive. Add it in Department Management first.`)
        }
      })
    }

    previewRows.value = rows
    previewErrors.value = issues
    previewDialog.value = true
  } catch (err) {
    error.value = err.message || 'Unable to read this file.'
  } finally {
    parsing.value = false
  }
}

function closePreview() {
  previewDialog.value = false
  previewRows.value = []
  previewErrors.value = []
}

async function confirmImport() {
  importing.value = true
  error.value = ''
  success.value = ''
  try {
    const payload = previewRows.value.map(({ studentId, firstName, lastName, email, role, year, department, academicYear, semester }) => ({
      studentId: extractAccountId(studentId || email),
      firstName,
      lastName,
      email: buildUniversityEmail(email, studentId),
      role,
      year: role === 'student' ? year : null,
      ...(role === 'student' ? { department, academicYear, semester } : {}),
    }))
    const result = await adminUserAPI.import(payload)
    success.value = `Successfully imported ${result.imported ?? payload.length} ${importType.value === 'student' ? 'students' : 'staff'} to the allowlist.`
    closePreview()
    await loadUsers()
  } catch (err) {
    error.value = err.message || 'Unable to import users.'
  } finally {
    importing.value = false
  }
}

function openCreate(type) {
  formType.value = type
  Object.assign(form, blankForm(), { role: type === 'student' ? 'student' : 'advisor' })
  dialog.value = true
}

async function createUser() {
  syncIdAndEmail()
  const validation = await formRef.value?.validate()
  if (validation && !validation.valid) return
  saving.value = true
  error.value = ''
  success.value = ''
  try {
    const normalizedId = extractAccountId(form.studentId || form.email)
    const normalizedEmail = buildUniversityEmail(form.email, normalizedId)

    const payload = {
      studentId: normalizedId,
      firstName: form.firstName.trim(),
      lastName: form.lastName.trim(),
      email: normalizedEmail,
      role: formType.value === 'student' ? 'student' : form.role,
      year: formType.value === 'student' ? form.year : null,
      ...(formType.value === 'student' ? { department: form.department, academicYear: Number(form.academicYear), semester: Number(form.semester) } : {}),
    }
    await adminUserAPI.create(payload)
    dialog.value = false
    success.value = `${formType.value === 'student' ? 'Student' : 'Staff member'} added to the university allowlist.`
    await loadUsers()
  } catch (err) {
    error.value = err.message || 'Unable to add user.'
  } finally {
    saving.value = false
  }
}

async function toggleActive(user) {
  error.value = ''
  success.value = ''
  try {
    await adminUserAPI.update(user._id, { isActive: !user.isActive })
    success.value = `Account ${user.isActive ? 'disabled' : 'enabled'}.`
    await loadUsers()
  } catch (err) {
    error.value = err.message || 'Unable to update account.'
  }
}

onMounted(loadUsers)
</script>

<style scoped>
.user-management-page {
  position: relative;
  min-height: 100vh;
  overflow: hidden;
  background: #f8f8ff;
  color: #1e293b;
}

.bg-mesh {
  position: fixed;
  inset: 0;
  z-index: 0;
  pointer-events: none;
  overflow: hidden;
}

.blob {
  position: absolute;
  border-radius: 50%;
  filter: blur(80px);
  opacity: 0.45;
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
  66% { transform: translate(-15px, 15px) scale(0.97); }
  100% { transform: translate(10px, -10px) scale(1.02); }
}

.page-inner {
  position: relative;
  z-index: 1;
}

.heading-icon {
  width: 52px;
  height: 52px;
  border-radius: 14px;
  display: grid;
  place-items: center;
  color: #1565c0;
  background: #dbeafe;
  flex-shrink: 0;
}
.page-title {
  margin: 0;
  color: #0f254b;
  font-size: clamp(1.5rem, 2.5vw, 1.95rem);
  line-height: 1.2;
  font-weight: 800;
  letter-spacing: -0.025em;
}
.page-subtitle {
  margin: 4px 0 0;
  color: #64748b;
  font-size: 0.92rem;
}

.metric-card {
  padding: 20px 22px;
  display: flex;
  align-items: center;
  gap: 16px;
  backdrop-filter: blur(14px);
  -webkit-backdrop-filter: blur(14px);
  border: 1px solid rgba(255, 255, 255, 0.85);
  box-shadow: 0 4px 20px rgba(79, 70, 229, 0.05) !important;
}
.metric-blue { background: linear-gradient(135deg, rgba(243, 247, 254, 0.88) 0%, rgba(248, 251, 255, 0.9) 100%); }
.metric-sky { background: linear-gradient(135deg, rgba(241, 247, 254, 0.88) 0%, rgba(248, 251, 255, 0.9) 100%); }
.metric-purple { background: linear-gradient(135deg, rgba(246, 244, 254, 0.88) 0%, rgba(250, 249, 255, 0.9) 100%); }
.metric-red { background: linear-gradient(135deg, rgba(253, 243, 244, 0.88) 0%, rgba(255, 249, 250, 0.9) 100%); }

.metric-icon {
  width: 54px;
  height: 54px;
  border-radius: 14px;
  display: grid;
  place-items: center;
  flex-shrink: 0;
}
.icon-blue { background: #dbeafe; color: #1565c0; }
.icon-sky { background: #dbeafe; color: #1976d2; }
.icon-purple { background: #ede9fe; color: #7c3aed; }
.icon-red { background: #fee2e2; color: #dc2626; }

.metric-label {
  color: #475569;
  font-size: 0.88rem;
  font-weight: 600;
}
.metric-value-row {
  display: flex;
  align-items: center;
  gap: 10px;
  margin-top: 4px;
}
.metric-value {
  color: #0f254b;
  font-size: 1.75rem;
  line-height: 1.1;
  font-weight: 800;
  letter-spacing: -0.02em;
}

.segmented-tabs {
  display: inline-flex;
  align-items: center;
  gap: 8px;
}
.seg-tab {
  display: inline-flex;
  align-items: center;
  gap: 9px;
  height: 44px;
  padding: 0 22px;
  border-radius: 10px;
  border: 1px solid rgba(219, 227, 239, 0.9);
  background: rgba(255, 255, 255, 0.85);
  backdrop-filter: blur(10px);
  color: #1e3a6e;
  font-size: 0.9rem;
  font-weight: 700;
  cursor: pointer;
  transition: all 0.18s ease;
}
.seg-tab:hover:not(.active) {
  background: #ffffff;
  border-color: #cbd5e1;
}
.seg-tab.active {
  background: #1565c0;
  border-color: #1565c0;
  color: #ffffff;
  box-shadow: 0 4px 12px rgba(21, 101, 192, 0.22);
}

.toolbar-actions :deep(.v-btn) {
  height: 42px;
  text-transform: none;
  font-weight: 600;
  font-size: 0.88rem;
  letter-spacing: 0;
  padding: 0 18px;
}
.btn-outline-blue {
  border-color: #3b82f6 !important;
  color: #1565c0 !important;
  background: rgba(255, 255, 255, 0.88) !important;
}
.btn-solid-blue {
  background: #1565c0 !important;
  color: #ffffff !important;
}
.action-divider {
  width: 1px;
  height: 26px;
  background: #cbd5e1;
  margin: 0 2px;
}

.filter-card {
  background: rgba(255, 255, 255, 0.88);
  backdrop-filter: blur(14px);
  -webkit-backdrop-filter: blur(14px);
  border: 1px solid rgba(255, 255, 255, 0.9);
  box-shadow: 0 4px 20px rgba(79, 70, 229, 0.05) !important;
  padding: 14px 18px 18px;
}
.filter-grid {
  display: flex;
  flex-wrap: wrap;
  align-items: flex-end;
  gap: 12px;
}
.filter-field-label {
  font-size: 0.78rem;
  font-weight: 600;
  color: #334155;
  margin-bottom: 5px;
}
.invisible-label {
  visibility: hidden;
  user-select: none;
}
.filter-search { flex: 1 1 250px; }
.filter-search-wide { flex: 1 1 340px; }
.filter-dept { flex: 0 1 210px; min-width: 185px; }
.filter-sm { flex: 0 1 130px; min-width: 115px; }
.filter-md { flex: 0 1 180px; min-width: 155px; }
.filter-refresh { flex: 0 0 auto; }

.filter-card :deep(.v-field) {
  background: #ffffff;
  font-size: 0.86rem;
}
.filter-card :deep(.v-field__outline) {
  --v-field-border-opacity: 0.22;
}
.btn-refresh {
  height: 40px;
  padding: 0 18px;
  background: #eff6ff !important;
  border: 1px solid #bfdbfe !important;
  color: #1565c0 !important;
  text-transform: none;
  font-weight: 600;
  font-size: 0.86rem;
  letter-spacing: 0;
}

.table-card {
  background: rgba(255, 255, 255, 0.9);
  backdrop-filter: blur(14px);
  -webkit-backdrop-filter: blur(14px);
  border: 1px solid rgba(255, 255, 255, 0.95);
  box-shadow: 0 4px 24px rgba(79, 70, 229, 0.06) !important;
  overflow: hidden;
}
.table-wrap {
  width: 100%;
  overflow-x: auto;
}
.users-table {
  background: transparent !important;
}
.users-table :deep(th) {
  background: rgba(244, 247, 252, 0.95) !important;
  color: #0f254b !important;
  font-size: 0.82rem !important;
  font-weight: 700 !important;
  border-bottom: 1px solid #e2e8f0 !important;
  white-space: nowrap;
}
.users-table :deep(td) {
  color: #1e293b;
  font-size: 0.86rem;
  height: 56px !important;
  border-bottom: 1px solid #f1f5f9 !important;
  white-space: nowrap;
}
.users-table :deep(.v-data-table__tr:hover > td) {
  background: rgba(248, 251, 255, 0.9) !important;
}

.id-cell {
  color: #334155;
  font-weight: 600;
}
.name-text {
  color: #0f172a;
  font-weight: 500;
}
.email-text {
  color: #334155;
}
.center-cell {
  color: #334155;
}

.dept-badge {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  padding: 4px 12px 4px 5px;
  border-radius: 999px;
  font-size: 0.8rem;
  font-weight: 600;
}
.dept-code {
  width: 24px;
  height: 24px;
  border-radius: 50%;
  display: inline-grid;
  place-items: center;
  color: #ffffff;
  font-size: 0.68rem;
  font-weight: 700;
  flex-shrink: 0;
}
.dept-blue { background: #eff6ff; color: #1d4ed8; }
.dept-blue .dept-code { background: #1d4ed8; }

.dept-purple { background: #f3e8ff; color: #6d28d9; }
.dept-purple .dept-code { background: #7c3aed; }

.dept-teal { background: #e0f2fe; color: #0f766e; }
.dept-teal .dept-code { background: #0d9488; }

.status-pill {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 4px 11px;
  border-radius: 999px;
  font-size: 0.78rem;
  font-weight: 600;
}
.status-dot {
  width: 7px;
  height: 7px;
  border-radius: 50%;
  background: currentColor;
}
.status-active {
  background: #dcfce7;
  color: #15803d;
}
.status-disabled {
  background: #fee2e2;
  color: #dc2626;
}

.table-footer {
  padding: 16px 20px;
  border-top: 1px solid #f1f5f9;
  background: rgba(255, 255, 255, 0.7);
}
.footer-summary {
  color: #475569;
  font-size: 0.86rem;
  font-weight: 500;
}
.rows-label {
  color: #475569;
  font-size: 0.86rem;
}
.rows-select {
  width: 76px;
}
.rows-select :deep(.v-field) {
  font-size: 0.85rem;
  background: #ffffff;
}
.page-nav-btn,
.page-num-btn {
  min-width: 32px;
  height: 32px;
  padding: 0 8px;
  border-radius: 8px;
  border: none;
  background: transparent;
  color: #334155;
  font-size: 0.86rem;
  font-weight: 600;
  display: inline-grid;
  place-items: center;
  cursor: pointer;
  transition: all 0.15s ease;
}
.page-nav-btn:hover:not(:disabled),
.page-num-btn:hover:not(.active) {
  background: #f1f5f9;
}
.page-nav-btn:disabled {
  opacity: 0.35;
  cursor: not-allowed;
}
.page-num-btn.active {
  background: #1565c0;
  color: #ffffff;
}
.page-ellipsis {
  padding: 0 4px;
  color: #94a3b8;
  font-size: 0.86rem;
}

.empty-state {
  padding: 40px 16px;
  text-align: center;
  color: #64748b;
}

@media (max-width: 960px) {
  .invisible-label { display: none; }
  .filter-search,
  .filter-search-wide,
  .filter-dept,
  .filter-sm,
  .filter-md,
  .filter-refresh {
    flex: 1 1 100%;
  }
  .btn-refresh {
    width: 100%;
  }
}

@media (max-width: 600px) {
  .segmented-tabs {
    width: 100%;
  }
  .seg-tab {
    flex: 1;
    justify-content: center;
    padding: 0 12px;
  }
  .toolbar-actions {
    width: 100%;
  }
  .toolbar-actions :deep(.v-btn) {
    flex: 1 1 100%;
  }
}
</style>