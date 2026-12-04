<template>
  <v-app>
    <GuestAppBar
      v-if="['welcome', 'public-guidelines', 'public-archive'].includes(route.name) || (route.name === 'student-archive' && !authService.isLoggedIn())"
    />

    <AdminAppBar
      v-else-if="['admin-dashboard', 'user-management', 'department-management', 'system-settings', 'project-score', 'academic-programs', 'admin-guidelines', 'admin-archive'].includes(route.name)"
    />

    <!-- Invitation is a standalone public page: intentionally no role-based AppBar. -->
    <StudentAppBar
      v-else-if="[
        'dashboard',
        'student-create',
        'student-archive',
        'student-submissions',
        'student-project',
        'invitee-dashboard'
      ].includes(route.name) && authService.isLoggedIn()"
    />

    <InstructorAppBar
      v-else-if="['instructor-dashboard', 'instructor-evaluate'].includes(route.name)"
    />

    <v-main>
      <router-view />
    </v-main>
  </v-app>
</template>

<script setup>
import { useRoute } from 'vue-router'
import { authService } from '@/services/authService'
import GuestAppBar from '@/components/appbar/GuestAppBar.vue'
import StudentAppBar from '@/components/appbar/StudentAppBar.vue'
import AdminAppBar from '@/components/appbar/AdminAppBar.vue'
import InstructorAppBar from '@/components/appbar/InstructorAppBar.vue'

const route = useRoute()
</script>

<style>
body {
  margin: 0;
  padding: 0;
  font-family: 'Plus Jakarta Sans', sans-serif !important;
}
</style>