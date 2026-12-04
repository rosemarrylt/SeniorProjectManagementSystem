<template>
  <v-app-bar
    flat
    color="#253B6E"
    theme="dark"
    class="custom-app-bar"
    height="70"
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

    <!-- Desktop navigation -->
    <div class="desktop-navigation d-none d-sm-flex">
      <v-btn
        variant="text"
        class="nav-btn"
        :class="{ 'active-btn': $route.path === '/' }"
        @click="goTo('/')"
      >
        Home
      </v-btn>

      <v-btn
        variant="text"
        class="nav-btn"
        :class="{ 'active-btn': $route.path === '/guidelines' }"
        @click="goTo('/guidelines')"
      >
        Guidelines
      </v-btn>

      <v-btn
        variant="text"
        class="nav-btn"
        :class="{ 'active-btn': $route.path === '/student/archive' }"
        @click="goTo('/student/archive')"
      >
        Project
      </v-btn>
    </div>

    <!-- Mobile hamburger menu -->
    <div class="d-flex d-sm-none">
      <v-menu
        v-model="mobileMenu"
        location="bottom end"
        transition="slide-y-transition"
        :close-on-content-click="true"
      >
        <template #activator="{ props }">
          <v-btn
            v-bind="props"
            icon
            variant="text"
            aria-label="Open navigation menu"
            class="mobile-menu-btn"
          >
            <v-icon size="26">
              {{ mobileMenu ? 'mdi-close' : 'mdi-menu' }}
            </v-icon>
          </v-btn>
        </template>

        <v-list
          theme="light"
          rounded="lg"
          min-width="190"
          elevation="12"
          class="mobile-nav-list mt-2 py-2"
        >
          <v-list-item
            prepend-icon="mdi-home-outline"
            title="Home"
            :active="$route.path === '/'"
            @click="goTo('/')"
          />

          <v-list-item
            prepend-icon="mdi-book-open-page-variant-outline"
            title="Guidelines"
            :active="$route.path === '/guidelines'"
            @click="goTo('/guidelines')"
          />

          <v-list-item
            prepend-icon="mdi-folder-outline"
            title="Project"
            :active="$route.path === '/student/archive'"
            @click="goTo('/student/archive')"
          />
        </v-list>
      </v-menu>
    </div>
  </v-app-bar>
</template>

<script setup>
import { ref } from 'vue'
import { useRouter } from 'vue-router'

const router = useRouter()
const mobileMenu = ref(false)

function goTo(path) {
  mobileMenu.value = false
  router.push(path)
}
</script>

<style scoped>
.custom-app-bar {
  padding: 0 20px;
  border-bottom: 1px solid rgba(255, 255, 255, 0.12) !important;
  box-shadow: 0 4px 20px rgba(15, 23, 42, 0.14) !important;
  z-index: 20;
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

.mobile-menu-btn {
  color: #ffffff !important;
}

.mobile-nav-list {
  border: 1px solid rgba(37, 59, 110, 0.08);
}

@media (max-width: 600px) {
  .custom-app-bar {
    padding: 0 12px;
  }

  .brand-area {
    flex: 1 1 auto;
    min-width: 0;
  }

  .brand-logo {
    flex-basis: 36px;
    width: 36px !important;
    height: 36px !important;
    margin-right: 9px;
  }

  .title-spacing {
    font-size: 0.85rem;
    line-height: 1.2;
    white-space: normal;
    max-width: 230px;
  }
}

@media (max-width: 380px) {
  .title-spacing {
    font-size: 0.78rem;
    max-width: 190px;
  }
}
</style>