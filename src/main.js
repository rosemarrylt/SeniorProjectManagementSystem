/**
 * main.js
 *
 * Bootstraps Vuetify and other plugins then mounts the App
 */

// Plugins
import { registerPlugins } from '@/plugins'
import { createI18nPlugin } from '@/plugins/i18n'

// Components
import App from './App.vue'

// Composables
import { createApp } from 'vue'

// Styles
import 'unfonts.css'

const app = createApp(App)

// ลงทะเบียน Plugins ของ Vuetify และอื่นๆ
registerPlugins(app)
app.use(createI18nPlugin())

// Mount app เข้ากับ DOM เป็นขั้นตอนสุดท้าย
app.mount('#app')