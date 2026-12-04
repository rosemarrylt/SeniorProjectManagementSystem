<template>
  <v-app-bar
    color="#253B6E"
    theme="dark"
    class="custom-app-bar"
    height="70"
    flat
  >
    <!-- BRAND -->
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
      <!-- Dashboard -->
      <v-btn
        variant="text"
        class="nav-btn"
        :class="{ 'active-btn': isActive('instructor-dashboard') }"
        @click="goTo('instructor-dashboard')"
      >
        {{ t('dashboard') }}
      </v-btn>

      <!-- User Manual -->
      <v-btn
        variant="text"
        class="nav-btn"
        @click="openUserManual"
      >
        <v-icon start size="20">
          mdi-book-open-page-variant
        </v-icon>
        {{ label('userManual') }}
      </v-btn>
    </div>

    <!-- LANGUAGE SWITCHER -->
    <v-btn
      variant="outlined"
      size="small"
      class="language-switcher"
      @click="toggleLanguage"
      :aria-label="label('switchLanguage')"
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
            <v-avatar size="24" color="white" class="mr-2">
              <v-icon color="#253B6E" size="16">
                mdi-account-tie
              </v-icon>
            </v-avatar>

            {{ displayUserId }}

            <v-icon end size="small">
              mdi-chevron-down
            </v-icon>
          </v-btn>
        </template>

        <v-list
          theme="light"
          rounded="lg"
          min-width="190"
          elevation="12"
          class="mt-2 py-2"
        >
          <v-list-item
            prepend-icon="mdi-account-circle-outline"
            :title="label('instructorAccount')"
            :subtitle="displayUserId"
            :ripple="false"
          />

          <v-divider class="my-1" />

          <v-list-item
            prepend-icon="mdi-logout"
            :title="t('logout')"
            base-color="red"
            @click="handleLogout"
          />
        </v-list>
      </v-menu>
    </div>

    <!-- MOBILE NAVIGATION -->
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
          min-width="245"
          elevation="12"
          class="mobile-menu-list mt-2 py-2"
        >
          <v-list-subheader>
            {{ label('instructorMenu') }}
          </v-list-subheader>

          <!-- Dashboard -->
          <v-list-item
            prepend-icon="mdi-view-dashboard-outline"
            :title="t('dashboard')"
            :active="isActive('instructor-dashboard')"
            @click="goTo('instructor-dashboard')"
          />

          <!-- User Manual -->
          <v-list-item
            prepend-icon="mdi-book-open-page-variant"
            :title="label('userManual')"
            @click="openUserManual"
          />

          <v-divider class="my-2" />

          <!-- Language -->
          <v-list-item
            prepend-icon="mdi-translate"
            :title="label('language')"
            :subtitle="languageState.locale === 'th'
              ? 'ไทย (TH)'
              : 'English (EN)'"
            @click="toggleLanguage"
          />

          <!-- Account -->
          <v-list-item
            prepend-icon="mdi-account-tie"
            :title="displayUserId"
            :subtitle="label('instructorAccount')"
            :ripple="false"
          />

          <!-- Logout -->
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
import { useRouter } from 'vue-router'

import {
  languageState,
  toggleLanguage,
  t
} from '@/plugins/i18n'

import NotificationBell from '@/components/common/NotificationBell.vue'
import { authService } from '@/services/authService'

const router = useRouter()

const mobileMenuOpen = ref(false)

const props = defineProps({
  pendingInvitationCount: {
    type: Number,
    default: 0
  }
})

const pendingInvitationCount = computed(() =>
  Math.max(0, Number(props.pendingInvitationCount) || 0)
)

// DISPLAY USER ID
const displayUserId = computed(() => {
  const user = authService.getUser() || {}

  return (
    user.instructorId ||
    user.staffId ||
    user.employeeId ||
    user.username ||
    user.userId ||
    user.email ||
    (languageState.locale === 'th'
      ? 'อาจารย์'
      : 'Instructor')
  )
})

// INSTRUCTOR LABELS
const instructorLabels = {
  th: {
    invitations: 'คำเชิญ',
    myProjects: 'โครงการของฉัน',
    evaluations: 'การประเมิน',
    instructorMenu: 'เมนูอาจารย์',
    instructorAccount: 'บัญชีอาจารย์',
    language: 'เปลี่ยนภาษา',
    switchLanguage: 'เปลี่ยนภาษา',
    userManual: 'คู่มือการใช้งาน'
  },

  en: {
    invitations: 'Invitations',
    myProjects: 'My Projects',
    evaluations: 'Evaluations',
    instructorMenu: 'เมนูอาจารย์',
    instructorAccount: 'บัญชีอาจารย์',
    language: 'Language',
    switchLanguage: 'Switch language',
    userManual: 'User Manual'
  }
}

function label(key) {
  const locale = languageState.locale === 'en' ? 'en' : 'th'

  return instructorLabels[locale][key] || key
}

// OPEN INSTRUCTOR USER MANUAL (PDF)
function openUserManual() {
  mobileMenuOpen.value = false

  const baseUrl = (import.meta.env.BASE_URL || '/').replace(/\/$/, '')
  const manualUrl = `${baseUrl}/manual/Instructor_User_Manual_Senior_Project.pdf`
  window.open(manualUrl, '_blank', 'noopener,noreferrer')
}

// CHECK ACTIVE ROUTE
function isActive(...routeNames) {
  return routeNames.includes(router.currentRoute.value.name)
}

// NAVIGATION
async function goTo(routeName) {
  mobileMenuOpen.value = false

  const resolvedRoute = router.resolve({
    name: routeName
  })

  if (!resolvedRoute.matched.length) {
    console.error(`Route not found: ${routeName}`)

    window.alert(
      `ไม่พบหน้าที่ต้องการ (${routeName}) กรุณาตรวจสอบ Router`
    )

    return
  }

  if (
    router.currentRoute.value.fullPath ===
    resolvedRoute.fullPath
  ) {
    return
  }

  try {
    await router.push({ name: routeName })
  } catch (error) {
    console.error(`Navigation failed: ${routeName}`, error)
  }
}

// LOGOUT
async function handleLogout() {
  mobileMenuOpen.value = false

  try {
    await authService.logout()
    await router.replace({ name: 'welcome' })
  } catch (error) {
    console.error('Logout failed:', error)
  }
}
</script>

<style scoped>
.custom-app-bar {
  padding: 0 20px;
  border-bottom: 1px solid rgba(255, 255, 255, 0.12) !important;
  box-shadow: 0 4px 20px rgba(15, 23, 42, 0.14) !important;
}

/* BRAND */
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

/* DESKTOP NAVIGATION */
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

/* LANGUAGE */
.language-switcher {
  color: #ffffff !important;
  border-color: rgba(255, 255, 255, 0.35) !important;
  border-radius: 8px !important;
  margin: 0 8px 0 12px;
  min-width: 52px;
  height: 34px !important;
  font-weight: 600;
}

/* NOTIFICATION */
.notification-area {
  display: flex;
  align-items: center;
  margin: 0 6px;
  flex: 0 0 auto;
}

/* USER MENU */
.desktop-user-menu {
  display: block;
}

.user-menu-btn {
  color: #ffffff !important;
  font-weight: 600 !important;
}

/* MOBILE */
.mobile-navigation {
  display: none;
}

.mobile-menu-button {
  color: #ffffff !important;
}

.mobile-menu-list {
  font-family: 'Plus Jakarta Sans', sans-serif;
}

/* TABLET */
@media (max-width: 1100px) {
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

/* MOBILE NAVIGATION */
@media (max-width: 850px) {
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
}

/* SMALL MOBILE */
@media (max-width: 760px) {
  .custom-app-bar {
    padding: 0 12px;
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

/* EXTRA SMALL MOBILE */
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