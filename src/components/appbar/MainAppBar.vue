<template>
  <MainAppBar v-if="$route.name !== 'welcome'" />
  <router-view />
</template>

<script setup>
import MainAppBar from '@/components/appbar/MainAppBar.vue'
</script>