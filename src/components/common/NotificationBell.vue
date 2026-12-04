<template>
  <div class="notification-wrapper">
    <v-menu
      v-model="menuOpen"
      location="bottom end"
      :close-on-content-click="false"
      offset="12"
      min-width="360"
      max-width="400"
      @update:model-value="onMenuChange"
    >
      <template #activator="{ props }">
        <v-btn v-bind="props" icon variant="text" class="bell-button" aria-label="Notifications">
          <v-badge
            v-if="unreadCount > 0"
            :content="unreadCount > 99 ? '99+' : unreadCount"
            color="error"
            floating
            offset-x="3"
            offset-y="3"
          >
            <v-icon icon="mdi-bell-outline" size="24" />
          </v-badge>
          <v-icon v-else icon="mdi-bell-outline" size="24" />
        </v-btn>
      </template>

      <v-card theme="light" color="white" class="notification-card" rounded="xl" elevation="0">
        <div class="notification-header">
          <div>
            <div class="header-title">Notifications</div>
            <div class="header-subtitle">
              You have {{ unreadCount }} unread {{ unreadCount === 1 ? 'notification' : 'notifications' }}
            </div>
          </div>
          <button class="mark-read-btn" :disabled="unreadCount === 0 || busy" @click="markAllAsRead">
            Mark all as read
          </button>
        </div>

        <v-divider color="#edf0f6" />

        <div v-if="loading" class="empty-state">
          <v-progress-circular indeterminate color="primary" size="28" />
          <p>Loading notifications...</p>
        </div>

        <div v-else-if="loadError" class="empty-state">
          <h4>Unable to load notifications</h4>
          <p>{{ loadError }}</p>
          <button class="mark-read-btn" @click="loadNotifications">Try again</button>
        </div>

        <div v-else-if="notifications.length" class="notification-list">
          <button
            v-for="item in notifications"
            :key="item.id"
            type="button"
            class="notification-item"
            :class="{ 'is-unread': !item.read }"
            @click="openNotification(item)"
          >
            <div class="notification-icon" :class="iconClass(item.type)">
              <v-icon :icon="iconFor(item.type)" size="21" />
            </div>
            <div class="notification-content">
              <div class="notification-title">
                {{ item.title }}
                <span v-if="!item.read" class="unread-dot"></span>
              </div>
              <p class="notification-message">{{ item.message }}</p>
              <span class="notification-time">
                <v-icon icon="mdi-clock-outline" size="13" />
                {{ formatTime(item.createdAt) }}
              </span>
            </div>
            <v-icon icon="mdi-chevron-right" size="19" class="item-arrow" />
          </button>
        </div>

        <div v-else class="empty-state">
          <div class="empty-icon"><v-icon icon="mdi-bell-check-outline" size="32" /></div>
          <h4>You're all caught up!</h4>
          <p>No notifications at the moment.</p>
        </div>

        <v-divider color="#edf0f6" />
        <div class="notification-footer">
          <v-icon icon="mdi-shield-check-outline" size="14" />
          Senior Project Management System
          <span v-if="socketConnected" class="live-indicator">LIVE</span>
        </div>
      </v-card>
    </v-menu>
  </div>
</template>

<script setup>
import { computed, onMounted, onBeforeUnmount, ref } from 'vue'
import { useRouter } from 'vue-router'
import { notificationAPI } from '@/services/api'
import { connectNotificationSocket, disconnectNotificationSocket } from '@/services/notificationSocket'

const router = useRouter()
const menuOpen = ref(false)
const notifications = ref([])
const loading = ref(false)
const busy = ref(false)
const loadError = ref('')
const socketConnected = ref(false)
const unreadCount = computed(() => notifications.value.filter(item => !item.read).length)

let socket = null
let onNewNotification = null
let onConnect = null
let onDisconnect = null

function normalize(item) {
  return {
    ...item,
    id: String(item.id || item._id),
    read: Boolean(item.read ?? item.readAt),
  }
}

async function loadNotifications() {
  loading.value = true
  loadError.value = ''
  try {
    const result = await notificationAPI.getMine()
    notifications.value = (result.data || []).map(normalize)
  } catch (error) {
    loadError.value = error.message || 'Please try again.'
  } finally {
    loading.value = false
  }
}

function addIncomingNotification(raw) {
  const item = normalize(raw)
  if (!item.id || notifications.value.some(existing => existing.id === item.id)) return
  notifications.value.unshift(item)
  notifications.value = notifications.value.slice(0, 40)
}

async function markAllAsRead() {
  if (!unreadCount.value || busy.value) return
  busy.value = true
  try {
    await notificationAPI.markAllRead()
    notifications.value = notifications.value.map(item => ({ ...item, read: true }))
  } catch (error) {
    console.error('[notifications] Mark all read failed:', error)
  } finally {
    busy.value = false
  }
}

async function openNotification(item) {
  if (!item.read) {
    try {
      await notificationAPI.markRead(item.id)
      const found = notifications.value.find(entry => entry.id === item.id)
      if (found) found.read = true
    } catch (error) {
      console.error('[notifications] Mark read failed:', error)
    }
  }

  menuOpen.value = false
  if (item.link) router.push(item.link)
}

function onMenuChange(open) {
  if (open && !notifications.value.length) loadNotifications()
}

function iconFor(type) {
  const icons = {
    project_invitation: 'mdi-email-outline',
    team_update: 'mdi-account-check-outline',
    submission_received: 'mdi-file-upload-outline',
    submission_update: 'mdi-file-check-outline',
    evaluation_request: 'mdi-clipboard-text-outline',
    evaluation_completed: 'mdi-check-decagram-outline',
    advisor_feedback: 'mdi-comment-text-outline',
    phase_unlocked: 'mdi-lock-open-variant-outline',
    deadline_reminder: 'mdi-clock-alert-outline',
    project_update: 'mdi-folder-outline',
    system: 'mdi-information-outline',
  }
  return icons[type] || 'mdi-bell-outline'
}

function iconClass(type) {
  if (type === 'project_invitation') return 'invitation'
  if (type === 'team_update') return 'team'
  if (type?.startsWith('submission') || type?.startsWith('evaluation')) return 'submission'
  return 'general'
}

function formatTime(value) {
  if (!value) return ''
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return ''
  const seconds = Math.max(0, Math.floor((Date.now() - date.getTime()) / 1000))
  if (seconds < 60) return 'Just now'
  if (seconds < 3600) return `${Math.floor(seconds / 60)} min ago`
  if (seconds < 86400) return `${Math.floor(seconds / 3600)} hr ago`
  if (seconds < 7 * 86400) return `${Math.floor(seconds / 86400)} days ago`
  return date.toLocaleDateString()
}

onMounted(async () => {
  await loadNotifications()
  const token = localStorage.getItem('auth_token')
  if (!token) return

  socket = connectNotificationSocket(token)
  if (!socket) return

  onNewNotification = payload => addIncomingNotification(payload)
  onConnect = () => { socketConnected.value = true }
  onDisconnect = () => { socketConnected.value = false }

  socket.on('notification:new', onNewNotification)
  socket.on('connect', onConnect)
  socket.on('disconnect', onDisconnect)
  socketConnected.value = socket.connected
})

onBeforeUnmount(() => {
  if (socket && onNewNotification) socket.off('notification:new', onNewNotification)
  if (socket && onConnect) socket.off('connect', onConnect)
  if (socket && onDisconnect) socket.off('disconnect', onDisconnect)
  // Do not disconnect a shared app-wide socket when this component unmounts.
})
</script>

<style scoped>
.notification-wrapper{display:flex;align-items:center}
.bell-button{width:42px;height:42px;color:#fff!important;border-radius:50%}
.bell-button:hover{background:rgba(255,255,255,.12)}
.notification-card{font-family:'Plus Jakarta Sans',sans-serif!important;background:#fff!important;color:#25324b!important;border:1px solid #e9edf5;overflow:hidden;box-shadow:0 16px 45px rgba(27,45,83,.16)!important}
.notification-header{background:#fff!important;color:#253b6e!important;padding:20px 20px 17px;display:flex;align-items:center;justify-content:space-between;gap:12px}
.header-title{color:#253b6e!important;font-size:16px;font-weight:800;margin-bottom:5px}
.header-subtitle{color:#929db0!important;font-size:11px}
.mark-read-btn{border:0;background:transparent;color:#4f46e5;font-family:inherit;font-size:10px;font-weight:800;text-transform:uppercase;white-space:nowrap;cursor:pointer}
.mark-read-btn:disabled{color:#b9c1d0;cursor:default}
.notification-list{max-height:365px;overflow-y:auto;background:#fff!important}
.notification-item{width:100%;display:flex;align-items:flex-start;gap:13px;padding:17px 19px;border:0;border-bottom:1px solid #f0f2f7;background:#fff!important;text-align:left;font-family:inherit;cursor:pointer;transition:background .2s}
.notification-item:hover{background:#f7f9ff!important}
.notification-item.is-unread{background:#f8faff!important}
.notification-icon{width:44px;height:44px;border-radius:14px;display:flex;align-items:center;justify-content:center;flex-shrink:0}
.notification-icon.invitation{background:#eeefff!important;color:#5145e5!important}
.notification-icon.team{background:#e8f8ef!important;color:#159653!important}
.notification-icon.submission{background:#fff5e5!important;color:#c18b29!important}
.notification-icon.general{background:#edf4ff!important;color:#3975d7!important}
.notification-content{flex:1;min-width:0;padding-top:2px}
.notification-title{display:flex;align-items:center;gap:7px;color:#253b6e!important;font-size:12px;font-weight:800;margin-bottom:6px}
.notification-message{color:#7d899e!important;font-size:11px;line-height:1.7;margin:0 0 8px}
.notification-time{display:inline-flex;align-items:center;gap:4px;color:#a0aabc!important;font-size:10px}
.unread-dot{width:7px;height:7px;border-radius:50%;background:#5145e5;flex-shrink:0}
.item-arrow{color:#c0c9d8!important;margin-top:11px}
.empty-state{min-height:200px;background:#fff!important;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;padding:25px;gap:8px}
.empty-icon{width:58px;height:58px;border-radius:18px;background:#eef2ff;color:#5145e5;display:flex;align-items:center;justify-content:center;margin-bottom:5px}
.empty-state h4{color:#253b6e!important;font-size:13px;font-weight:800;margin:0 0 6px}
.empty-state p{color:#929db0!important;font-size:11px;margin:0}
.notification-footer{display:flex;justify-content:center;align-items:center;gap:6px;padding:13px;background:#fff!important;color:#a0aabc!important;font-size:9px}
.live-indicator{margin-left:4px;color:#159653;font-size:9px;font-weight:800}
.notification-list::-webkit-scrollbar{width:5px}
.notification-list::-webkit-scrollbar-thumb{background:#dce2ee;border-radius:10px}
</style>
