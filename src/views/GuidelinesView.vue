<template>
  <div class="guidelines-page d-flex align-center justify-center pa-4">
    <div class="content-box w-100">
      <!-- ปุ่มย้อนกลับ -->
      <div class="mb-4">
        <v-btn
          variant="text"
          class="back-btn text-none px-2"
          @click="goBack"
        >
          <v-icon start icon="mdi-arrow-left" size="18"></v-icon>
          Back to Home
        </v-btn>
      </div>

      <!-- การ์ดหลัก -->
      <v-card class="template-card pa-8 rounded-xl" elevation="0">
        <div class="d-flex flex-column flex-sm-row align-sm-center justify-space-between gap-4 mb-5">
          <!-- ฝั่งซ้าย: ไอคอน + ชื่อไฟล์ -->
          <div class="d-flex align-center">
            <div class="zip-icon-wrapper mr-4">
              <v-icon
                icon="mdi-folder-zip-outline"
                color="#2563eb"
                size="30"
              ></v-icon>
            </div>
            <div>
              <div class="badge-text mb-1">DOCUMENT TEMPLATE</div>
              <a
                href="/file/Example Template.rar"
                download
                class="template-link"
              >
                Example for document template
              </a>
            </div>
          </div>

          <!-- ฝั่งขวา: ปุ่มกดโหลดชัดเจน -->
          <v-btn
            href="/file/ExampleTemplate.rar"
            download
            color="#3b82f6"
            class="download-btn text-none px-5 rounded-lg mt-4 mt-sm-0"
            height="44"
            elevation="0"
          >
            <v-icon start icon="mdi-download" size="18"></v-icon>
            Download .rar
          </v-btn>
        </div>

        <v-divider class="mb-5 border-opacity-50"></v-divider>

        <!-- รายการไฟล์ด้านใน -->
        <ul class="template-list pl-6 mb-0">
          <li class="mb-2">Template for book chapter document.</li>
          <li>Template for paper document.</li>
        </ul>
      </v-card>
    </div>
  </div>
</template>

<script setup>
import { useRouter } from 'vue-router';

const router = useRouter();

const goBack = () => {
  router.push('/');
};
</script>

<style scoped>
.guidelines-page {
  min-height: 100vh;
  /* พื้นหลังไล่สีโทนเดียวกับหน้า Home */
  background: radial-gradient(circle at 15% 20%, #eef2ff 0%, #f8fafc 45%, #e0e7ff 100%);
  font-family: 'Inter', 'Prompt', sans-serif;
}

.content-box {
  max-width: 720px;
}

.back-btn {
  color: #475569;
  font-weight: 600;
  font-size: 0.9rem;
  letter-spacing: 0;
  transition: color 0.2s ease, transform 0.2s ease;
}

.back-btn:hover {
  color: #1e293b;
  background-color: rgba(255, 255, 255, 0.6);
  transform: translateX(-2px);
}

.template-card {
  background: rgba(255, 255, 255, 0.95);
  backdrop-filter: blur(10px);
  border: 1px solid #e2e8f0;
  box-shadow: 0 20px 40px rgba(15, 23, 42, 0.06) !important;
}

.zip-icon-wrapper {
  width: 54px;
  height: 54px;
  min-width: 54px;
  border-radius: 14px;
  background: #eff6ff;
  border: 1px solid #dbeafe;
  display: flex;
  align-items: center;
  justify-content: center;
}

.badge-text {
  font-size: 0.7rem;
  font-weight: 700;
  letter-spacing: 0.8px;
  color: #64748b;
}

.template-link {
  font-size: 1.35rem;
  font-weight: 700;
  color: #1e293b;
  text-decoration: none;
  transition: color 0.2s ease;
}

.template-link:hover {
  color: #2563eb;
  text-decoration: underline;
  text-underline-offset: 4px;
}

.download-btn {
  color: #ffffff !important;
  font-weight: 600;
  letter-spacing: 0.2px;
  box-shadow: 0 4px 12px rgba(59, 130, 246, 0.25) !important;
}

.download-btn:hover {
  background-color: #2563eb !important;
}

.template-list {
  color: #475569;
  font-size: 1rem;
  line-height: 1.75;
}

.template-list li::marker {
  color: #3b82f6;
}
</style>