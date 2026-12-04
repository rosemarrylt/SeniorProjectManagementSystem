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
        Senior Project Management System
      </v-toolbar-title>
    </div>

    <v-spacer />

    <!-- DESKTOP NAVIGATION -->
    <div class="desktop-navigation">
      <v-btn
        variant="text"
        class="nav-btn"
        :class="{ 'active-btn': $route.name === 'admin-dashboard' }"
        :to="{ name: 'admin-dashboard' }"
      >
        Dashboard
      </v-btn>

      <v-btn
        variant="text"
        class="nav-btn"
        :class="{ 'active-btn': $route.name === 'user-management' }"
        :to="{ name: 'user-management' }"
      >
        User Management
      </v-btn>

      <v-btn
        variant="text"
        class="nav-btn"
        :class="{ 'active-btn': $route.name === 'academic-programs' }"
        :to="{ name: 'academic-programs' }"
      >
        Academic Programs
      </v-btn>

      <v-btn
        variant="text"
        class="nav-btn"
        :class="{ 'active-btn': $route.name === 'admin-archive' }"
        :to="{ name: 'admin-archive' }"
      >
        Archive
      </v-btn>

      <v-btn
        variant="text"
        class="nav-btn"
        :class="{ 'active-btn': ['system-settings', 'department-management'].includes($route.name) }"
        :to="{ name: 'system-settings' }"
      >
        Academic Term
      </v-btn>

      <v-btn
        variant="text"
        class="nav-btn"
        @click="openUserManual"
      >
        <v-icon start size="19">
          mdi-book-open-page-variant
        </v-icon>
        User Manual
      </v-btn>
    </div>

    <!-- DESKTOP ADMIN MENU -->
    <div class="desktop-user-menu">
      <v-menu transition="slide-y-transition">
        <template #activator="{ props }">
          <v-btn v-bind="props" class="nav-btn admin-btn" variant="text">
            Admin
            <v-icon end size="small">mdi-chevron-down</v-icon>
          </v-btn>
        </template>

        <v-list
          theme="light"
          rounded="lg"
          min-width="190"
          elevation="12"
          class="mt-2 py-2 border"
        >
          <v-list-item
            prepend-icon="mdi-account-outline"
            title="Profile"
            class="menu-item-light"
            link
          />

          <v-divider class="my-1" />

          <v-list-item
            prepend-icon="mdi-logout"
            base-color="red-darken-1"
            class="menu-item-light"
            @click="handleLogout"
            link
          >
            <template #title>
              <span class="font-weight-bold text-red-darken-1">Logout</span>
            </template>
          </v-list-item>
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
            aria-label="Open menu"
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
          min-width="230"
          elevation="12"
          class="mt-2 py-2"
        >
          <v-list-subheader>Admin Menu</v-list-subheader>

          <v-list-item
            prepend-icon="mdi-view-dashboard-outline"
            title="Dashboard"
            :active="$route.name === 'admin-dashboard'"
            :to="{ name: 'admin-dashboard' }"
          />

          <v-list-item
            prepend-icon="mdi-account-group-outline"
            title="User Management"
            :active="$route.name === 'user-management'"
            :to="{ name: 'user-management' }"
          />

          <v-list-item
            prepend-icon="mdi-school-outline"
            title="Academic Programs"
            :active="$route.name === 'academic-programs'"
            :to="{ name: 'academic-programs' }"
          />

          <v-list-item
            prepend-icon="mdi-archive-outline"
            title="Project Archive"
            :active="$route.name === 'admin-archive'"
            :to="{ name: 'admin-archive' }"
          />

          <v-list-item
            prepend-icon="mdi-domain"
            title="Department Management"
            :active="['system-settings', 'department-management'].includes($route.name)"
            :to="{ name: 'system-settings' }"
          />

          <v-list-item
            prepend-icon="mdi-book-open-page-variant"
            title="User Manual"
            @click="openUserManual"
          />

          <v-divider class="my-2" />

          <v-list-item
            prepend-icon="mdi-account-outline"
            title="Profile"
            link
          />

          <v-list-item
            prepend-icon="mdi-logout"
            title="Logout"
            base-color="red"
            @click="handleLogout"
          />
        </v-list>
      </v-menu>
    </div>
  </v-app-bar>
</template>

<script setup>
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import { authService } from '@/services/authService'

const router = useRouter()
const mobileMenuOpen = ref(false)

const openUserManual = () => {
  mobileMenuOpen.value = false
  const baseUrl = (import.meta.env.BASE_URL || '/').replace(/\/$/, '')
  const manualUrl = `${baseUrl}/manual/Admin_User_Manual_Senior_Project.pdf`
  window.open(manualUrl, '_blank', 'noopener,noreferrer')
}

const handleLogout = () => {
  mobileMenuOpen.value = false
  authService.logout()
  router.replace({ name: 'welcome' })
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
  padding: 0 14px !important;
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

.desktop-user-menu {
  display: block;
}

.admin-btn {
  border: 1px solid rgba(255, 255, 255, 0.3);
  color: #ffffff !important;
  font-weight: 600 !important;
  margin-left: 10px;
}

.menu-item-light {
  font-weight: 600 !important;
  color: #2c3e50 !important;
}

.menu-item-light:hover {
  background-color: #f5f7fb !important;
}

.mobile-navigation {
  display: none;
}

.mobile-menu-button {
  color: #ffffff !important;
}

@media (max-width: 1120px) {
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

@media (max-width: 960px) {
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
  }

  .brand-logo {
    flex-basis: 36px;
    width: 36px !important;
    height: 36px !important;
    margin-right: 9px;
  }

  .title-spacing {
    font-size: 0.88rem;
    overflow: hidden;
    text-overflow: ellipsis;
  }
}
</style>