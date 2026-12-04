
<template>
  <v-app-bar
    color="#253B6E"
    theme="dark"
    class="custom-app-bar"
    height="70"
    flat
  >
    <div class="brand-area">
      <v-img
        src="@/assets/ADT.png"
        width="46"
        max-width="46"
        class="brand-logo"
        contain
      />

      <v-toolbar-title class="font-weight-bold title-spacing">
        {{ t('appTitle') }}
      </v-toolbar-title>
    </div>

    <v-spacer />

    <!-- DESKTOP NAVIGATION -->
    <div class="desktop-navigation">
      <v-btn
        variant="text"
        class="nav-btn"
        :class="{ 'active-btn': $route.name === 'dashboard' }"
        @click="goTo('dashboard')"
      >
        {{ t('dashboard') }}
      </v-btn>

      <v-btn
        variant="text"
        class="nav-btn"
        :class="{
          'active-btn':
            $route.name === 'student-project' ||
            $route.name === 'student-create'
        }"
        :loading="checkingProject"
        :disabled="checkingProject"
        @click="goToProject"
      >
        {{ t('project') }}
      </v-btn>

      <v-btn
        variant="text"
        class="nav-btn"
        :class="{ 'active-btn': $route.name === 'student-submissions' }"
        @click="goTo('student-submissions')"
      >
        {{ t('submissions') }}
      </v-btn>

      <!-- USER MANUAL -->
      <v-btn
        variant="text"
        class="nav-btn"
        @click="openUserManual"
      >
        <v-icon start>
          mdi-book-open-page-variant-outline
        </v-icon>
        {{ isThai ? 'คู่มือการใช้งาน' : 'User Manual' }}
      </v-btn>
    </div>

    <!-- LANGUAGE SWITCHER -->
    <v-btn
      variant="outlined"
      size="small"
      class="language-switcher"
      @click="toggleLanguage"
    >
      {{ languageState.locale === 'th' ? 'TH' : 'EN' }}
    </v-btn>

    <!-- NOTIFICATION -->
    <div class="notification-area">
      <NotificationBell />
    </div>

    <!-- DESKTOP USER MENU -->
    <div class="desktop-user-menu">
      <v-menu transition="slide-y-transition">
        <template #activator="{ props }">
          <v-btn
            v-bind="props"
            class="nav-btn user-menu-btn"
            variant="text"
          >
            {{ displayUserId }}
            <v-icon end size="small">
              mdi-chevron-down
            </v-icon>
          </v-btn>
        </template>

        <v-list
          theme="light"
          rounded="lg"
          min-width="160"
          elevation="12"
          class="mt-2 py-2"
        >
          <v-list-item
            prepend-icon="mdi-logout"
            :title="t('logout')"
            base-color="red"
            @click="handleLogout"
          />
        </v-list>
      </v-menu>
    </div>

    <!-- MOBILE MENU -->
    <div class="mobile-navigation">
      <v-menu
        v-model="mobileMenuOpen"
        location="bottom end"
        transition="slide-y-transition"
        :close-on-content-click="true"
      >
        <template #activator="{ props }">
          <v-btn
            v-bind="props"
            icon
            variant="text"
            class="mobile-menu-button"
            :aria-label="t('openMenu')"
          >
            <v-icon
              :icon="mobileMenuOpen ? 'mdi-close' : 'mdi-menu'"
              size="26"
            />
          </v-btn>
        </template>

        <v-list
          theme="light"
          rounded="lg"
          min-width="220"
          elevation="12"
          class="mobile-menu-list mt-2 py-2"
        >
          <v-list-subheader>
            {{ t('studentMenu') }}
          </v-list-subheader>

          <v-list-item
            prepend-icon="mdi-view-dashboard-outline"
            :title="t('dashboard')"
            :active="$route.name === 'dashboard'"
            @click="goTo('dashboard')"
          />

          <v-list-item
            prepend-icon="mdi-folder-outline"
            :title="t('project')"
            :active="
              $route.name === 'student-project' ||
              $route.name === 'student-create'
            "
            :disabled="checkingProject"
            @click="goToProject"
          />

          <v-list-item
            prepend-icon="mdi-file-document-outline"
            :title="t('submissions')"
            :active="$route.name === 'student-submissions'"
            @click="goTo('student-submissions')"
          />

          <!-- USER MANUAL MOBILE -->
          <v-list-item
            prepend-icon="mdi-book-open-page-variant-outline"
            :title="isThai ? 'คู่มือการใช้งาน' : 'User Manual'"
            @click="openUserManual"
          />

          <v-divider class="my-2" />

          <v-list-item
            prepend-icon="mdi-account-outline"
            :title="displayUserId"
            :subtitle="t('studentAccount')"
            :ripple="false"
          />

          <v-list-item
            prepend-icon="mdi-logout"
            :title="t('logout')"
            base-color="red"
            @click="handleLogout"
          />
        </v-list>
      </v-menu>
    </div>
  </v-app-bar>
</template>

<script setup>
import { computed, ref } from 'vue'
import { languageState, toggleLanguage, t } from '@/plugins/i18n'
import { useRouter } from 'vue-router'

import NotificationBell from '@/components/common/NotificationBell.vue'
import { projectAPI } from '@/services/api'
import { authService } from '@/services/authService'

const router = useRouter()

const mobileMenuOpen = ref(false)
const checkingProject = ref(false)

const isThai = computed(() => languageState.locale === 'th')

// Display User ID
const displayUserId = computed(() => {
  const user = authService.getUser() || {}
  const email = typeof user.email === 'string' ? user.email.trim() : ''
  const emailName = email.includes('@') ? email.split('@')[0] : email

  return emailName || user.studentId || user.username || user.userId || 'Student'
})

// Navigate
function goTo(routeName) {
  mobileMenuOpen.value = false

  if (router.currentRoute.value.name === routeName) {
    return
  }

  router.push({ name: routeName })
}

// Navigate to Project
async function goToProject() {
  if (checkingProject.value) return

  mobileMenuOpen.value = false
  checkingProject.value = true

  try {
    const response = await projectAPI.getMine()
    const project = response?.data

    if (project && project._id) {
      await router.push({
        name: 'student-project',
        params: { id: project._id }
      })
    } else {
      await router.push({ name: 'student-create' })
    }
  } catch (error) {
    console.error('Failed to load student project:', error)
    window.alert(error.message || t('loadProjectError'))
  } finally {
    checkingProject.value = false
  }
}

// Open User Manual PDF
function openUserManual() {
  window.open(
    '/manual/Student_User_Manual_Senior_Project.pdf',
    '_blank',
    'noopener,noreferrer'
  )

  mobileMenuOpen.value = false
}

// Logout
function handleLogout() {
  localStorage.removeItem('auth_token')
  localStorage.removeItem('user_role')
  localStorage.removeItem('user_data')

  mobileMenuOpen.value = false
  router.push({ name: 'welcome' })
}
</script>

<style scoped>
.custom-app-bar {
  padding: 0 20px;
  border-bottom: 1px solid rgba(255, 255, 255, 0.12) !important;
  box-shadow: 0 4px 20px rgba(15, 23, 42, 0.14) !important;
}

.brand-area {
  display: flex;
  align-items: center;
  flex: 0 0 auto;
}

.brand-logo {
  flex: 0 0 46px;
  margin-right: 12px;
}

.title-spacing {
  font-size: 1.08rem;
  letter-spacing: 0.2px;
  white-space: nowrap;
  overflow: visible;
}

.desktop-navigation {
  display: flex;
  align-items: center;
  gap: 6px;
}

.nav-btn {
  text-transform: none !important;
  font-weight: 500 !important;
  font-size: 0.92rem;
  letter-spacing: 0.2px;
  height: 38px !important;
  padding: 0 16px !important;
  border-radius: 10px !important;
  color: rgba(255, 255, 255, 0.85) !important;
  transition: all 0.2s ease;
}

.nav-btn:hover {
  background: rgba(255, 255, 255, 0.1) !important;
  color: #ffffff !important;
}

.active-btn {
  background: rgba(255, 255, 255, 0.18) !important;
  border: 1px solid rgba(255, 255, 255, 0.22);
  color: #ffffff !important;
  font-weight: 600 !important;
}

.language-switcher {
  color: #ffffff !important;
  border-color: rgba(255, 255, 255, 0.35) !important;
  border-radius: 8px !important;
  margin: 0 8px 0 12px;
  min-width: 52px;
  height: 34px !important;
  font-weight: 600;
}

.notification-area {
  display: flex;
  align-items: center;
  margin: 0 6px;
  flex: 0 0 auto;
}

.desktop-user-menu {
  display: block;
}

.user-menu-btn {
  color: #ffffff !important;
  font-weight: 600 !important;
}

.mobile-navigation {
  display: none;
}

.mobile-menu-button {
  color: #ffffff !important;
}

.mobile-menu-list {
  font-family: 'Plus Jakarta Sans', sans-serif;
}

@media (max-width: 960px) {
  .custom-app-bar {
    padding: 0 12px;
  }

  .title-spacing {
    font-size: 0.95rem;
  }

  .nav-btn {
    padding: 0 10px !important;
    font-size: 0.85rem;
  }
}

@media (max-width: 760px) {
  .custom-app-bar {
    padding: 0 12px;
  }

  .brand-area {
    flex: 1 1 auto;
    min-width: 0;
  }

  .desktop-navigation,
  .desktop-user-menu {
    display: none;
  }

  .mobile-navigation {
    display: flex;
    align-items: center;
    margin-left: 2px;
  }

  .brand-logo {
    flex-basis: 36px;
    width: 36px !important;
    height: 36px !important;
    margin-right: 9px;
  }

  .title-spacing {
    max-width: min(48vw, 250px);
    overflow: hidden;
    text-overflow: ellipsis;
    font-size: 0.82rem;
    letter-spacing: 0;
  }

  .notification-area {
    margin: 0 3px 0 0;
  }
}

@media (max-width: 380px) {
  .custom-app-bar {
    padding: 0 7px;
  }

  .brand-logo {
    flex-basis: 32px;
    width: 32px !important;
    height: 32px !important;
    margin-right: 7px;
  }

  .title-spacing {
    max-width: 42vw;
    font-size: 0.75rem;
  }

  .notification-area {
    margin-right: 0;
  }
}
</style>
