<template>
  <v-card variant="outlined" class="rounded-lg pa-6 border-grey-lighten-2 bg-white">
    <div class="text-h6 font-weight-bold mb-4">Abstract</div>
    <div class="text-body-1 text-grey-darken-3 leading-relaxed">
      {{ content || 'ยังไม่มีข้อมูลบทคัดย่อในขณะนี้' }}
    </div>
  </v-card>
</template>

<script setup>
defineProps({
  content: String
});
</script>

<style scoped>
.leading-relaxed {
  line-height: 1.8;
}
</style>