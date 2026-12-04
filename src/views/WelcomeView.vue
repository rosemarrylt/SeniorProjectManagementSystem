<template>
  <transition name="fade">
    <!-- Loading -->
    <div v-if="isLoading" class="loader-wrapper">
      <div class="loader-ring"></div>
      <p class="loading-text">Loading Senior Project System...</p>
    </div>

    <!-- Main Page -->
    <div
      v-else
      class="welcome-container"
      ref="containerRef"
      @mousemove="handleMouseMove"
    >
      <div class="aurora-bg">
        <div class="aurora-blob blob-1"></div>
        <div class="aurora-blob blob-2"></div>
        <div class="aurora-blob blob-3"></div>
        <div class="noise-overlay"></div>
      </div>

      <div class="wrapper">
        <!-- LEFT: Content -->
        <div class="left">
          <div class="badge animate-enter" style="--delay: 0.1s">
            <span class="badge-dot"></span>
            Mae Fah Luang University
          </div>

          <h1 class="headline animate-enter" style="--delay: 0.2s">
            Online Senior Project<br>
            <span class="gradient-text">Submission System</span>
          </h1>

          <p class="sub animate-enter" style="--delay: 0.3s">
            For students and faculty members to submit, track, and manage
            senior projects online all in one unified platform.
          </p>

          <div class="action-group animate-enter" style="--delay: 0.4s">
            <button
              class="btn-primary"
              @click="$router.push({ name: 'public-archive' })"
            >
              Explore projects
              <svg
                class="icon-arrow"
                width="16"
                height="16"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                stroke-width="2.5"
                stroke-linecap="round"
                stroke-linejoin="round"
              >
                <path d="M5 12h14M12 5l7 7-7 7"/>
              </svg>
            </button>
          </div>
        </div>

        <!-- RIGHT: Parallax & Login -->
        <div class="right animate-enter" style="--delay: 0.3s">
          <div
            class="parallax-layer ring-layer"
            :style="{
              transform: `translate(${parallax.slow.x}px, ${parallax.slow.y}px)`
            }"
          >
            <div class="deco-ring ring-lg"></div>
            <div class="deco-ring ring-md"></div>
          </div>

          <!-- Login Panel -->
          <div class="login-panel glass-panel">
            <div class="card-logo">
              <img
                src="@/assets/ADT.png"
                alt="ADT Logo"
                class="adt-logo-img"
              />
            </div>

            <div class="card-eyebrow">MFU Portal</div>

            <h2 class="card-title waviy">
              <span style="--i:1">Welcome Back</span>
            </h2>

            <div class="login-form">
              <p class="login-description">
                Sign in with your Mae Fah Luang University Google account.
              </p>

              <div
                ref="googleButtonRef"
                id="googleSignInButton"
                class="google-button-wrapper"
              ></div>

              <div v-if="isLoggingIn" class="button-loading login-progress">
                <span class="spinner"></span>
                Signing in...
              </div>

              <div v-if="showDemoAccess" class="demo-entry">
                <div class="divider-or"><span>OR</span></div>
                <button
                  type="button"
                  class="btn-demo"
                  :disabled="isLoggingIn || isLoadingAccounts"
                  @click="openDemoSelector"
                >
                  <span aria-hidden="true">▦</span>
                  {{ isLoadingAccounts ? 'Loading accounts...' : 'Demo Login · Select Account' }}
                </button>
              </div>

              <div v-if="showDemoSelector" class="demo-modal-backdrop" @click.self="closeDemoSelector">
                <section class="demo-modal" role="dialog" aria-modal="true" aria-labelledby="demo-title">
                  <div class="demo-modal-header">
                    <div>
                      <p class="demo-modal-eyebrow">PRESENTATION MODE</p>
                      <h3 id="demo-title">Choose Demo Account</h3>
                      <p class="demo-modal-subtitle">Accounts are loaded directly from the database.</p>
                    </div>
                    <button type="button" class="demo-close" aria-label="Close" @click="closeDemoSelector">×</button>
                  </div>

                  <div class="demo-filters">
                    <button
                      v-for="role in demoRoles"
                      :key="role.value"
                      type="button"
                      :class="['demo-filter', { active: selectedDemoRole === role.value }]"
                      @click="selectedDemoRole = role.value"
                    >
                      {{ role.label }}
                    </button>
                  </div>

                  <div v-if="demoAccountsError" class="demo-error" role="alert">
                    {{ demoAccountsError }}
                  </div>

                  <div v-else-if="isLoadingAccounts" class="demo-empty">
                    <span class="spinner"></span>
                    Loading accounts from MongoDB...
                  </div>

                  <div v-else-if="filteredDemoAccounts.length === 0" class="demo-empty">
                    No active accounts found for this role.
                  </div>

                  <div v-else class="demo-account-list">
                    <button
                      v-for="account in filteredDemoAccounts"
                      :key="account.id"
                      type="button"
                      class="demo-account"
                      :disabled="isLoggingIn"
                      @click="loginAsDemo(account)"
                    >
                      <span class="demo-avatar">{{ getInitials(account) }}</span>
                      <span class="demo-account-info">
                        <strong>{{ account.firstName }} {{ account.lastName }}</strong>
                        <small>{{ account.studentId }} · {{ account.department || 'No department' }}</small>
                      </span>
                      <span class="demo-role-badge">{{ account.role }}</span>
                      <span class="demo-account-arrow">›</span>
                    </button>
                  </div>

                  <p class="demo-modal-footnote">
                    Demo access is intended for local development and project presentations only.
                  </p>
                </section>
              </div>

            <p
              v-if="loginError"
              class="google-note error-message"
              role="alert"
            >
              {{ loginError }}
            </p>

            <p v-else class="google-note">
              Use an authorized university account or an approved test Gmail account.
            </p>
            </div>

            <div class="trust-badges">
              <div class="trust-item">
                <svg
                  width="14"
                  height="14"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  stroke-width="2.5"
                  stroke-linecap="round"
                  stroke-linejoin="round"
                >
                  <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>
                </svg>
                Secure University Login
              </div>

              <div class="trust-item">
                <svg
                  width="14"
                  height="14"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  stroke-width="2.5"
                  stroke-linecap="round"
                  stroke-linejoin="round"
                >
                  <polyline points="22 12 18 12 15 21 9 3 6 12 2 12"/>
                </svg>
                Real-time Tracking
              </div>
            </div>

            <div class="privacy">
              By signing in, you agree to our
              <a href="#">Terms</a> &
              <a href="#">Privacy Policy</a>.
            </div>
          </div>
        </div>
      </div>
    </div>
  </transition>
</template>

<script setup>
import { ref, reactive, computed, onMounted, onUnmounted, nextTick } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { authService } from '@/services/authService'

const router = useRouter()
const route = useRoute()

const GOOGLE_CLIENT_ID =
  '46838482926-nnah5d2aagpj1qitf3amqubhgdqjrsrp.apps.googleusercontent.com'

const containerRef = ref(null)
const googleButtonRef = ref(null)
const isLoading = ref(true)
const isLoggingIn = ref(false)
const loginError = ref('')
const showDemoSelector = ref(false)
const isLoadingAccounts = ref(false)
const demoAccounts = ref([])
const demoAccountsError = ref('')
const selectedDemoRole = ref('all')

const showDemoAccess = import.meta.env.DEV &&
  new URLSearchParams(window.location.search).get('demo') === '1'

const demoRoles = [
  { label: 'All', value: 'all' },
  { label: 'Student', value: 'student' },
  { label: 'Advisor', value: 'advisor' },
  { label: 'Committee', value: 'committee' },
  { label: 'Instructor', value: 'instructor' },
]

const filteredDemoAccounts = computed(() => {
  if (selectedDemoRole.value === 'all') return demoAccounts.value
  return demoAccounts.value.filter(
    (account) => account.role === selectedDemoRole.value
  )
})

const parallax = reactive({
  slow: { x: 0, y: 0 },
  base: { x: 0, y: 0 },
  fast: { x: 0, y: 0 },
})

const target = reactive({
  slow: { x: 0, y: 0 },
  base: { x: 0, y: 0 },
  fast: { x: 0, y: 0 },
})

let rafId = null
let loadingTimer = null
let googleScript = null
let googleInitialized = false

const lerp = (start, end, amount) => {
  return start + (end - start) * amount
}

const tick = () => {
  for (const key of ['slow', 'base', 'fast']) {
    parallax[key].x = lerp(parallax[key].x, target[key].x, 0.06)
    parallax[key].y = lerp(parallax[key].y, target[key].y, 0.06)
  }

  rafId = window.requestAnimationFrame(tick)
}

const handleMouseMove = (event) => {
  const element = containerRef.value
  if (!element) return

  const rect = element.getBoundingClientRect()
  const centerX = ((event.clientX - rect.left) / rect.width - 0.5) * 2
  const centerY = ((event.clientY - rect.top) / rect.height - 0.5) * 2

  target.slow.x = centerX * 3
  target.slow.y = centerY * 3
  target.base.x = centerX * 5
  target.base.y = centerY * 5
  target.fast.x = centerX * 8
  target.fast.y = centerY * 8
}

const roleRoutes = {
  student: 'dashboard',
  advisor: 'instructor-dashboard',
  committee: 'instructor-dashboard',
  instructor: 'instructor-dashboard',
  admin: 'admin-dashboard',
}

const handleGoogleCredential = async (response) => {
  if (isLoggingIn.value) return

  loginError.value = ''
  isLoggingIn.value = true

  try {
    if (!response?.credential) {
      throw new Error('Google did not return an ID token. Please try again.')
    }

    const user = await authService.loginWithGoogle(response.credential)
    const destination = roleRoutes[user.role]

    if (!destination) {
      authService.logout()
      throw new Error(`Dashboard for role "${user.role}" is not available yet.`)
    }

    const redirectPath = route.query.redirect

    if (
      typeof redirectPath === 'string' &&
      redirectPath.startsWith('/invitation/')
    ) {
      await router.replace(redirectPath)
    } else {
      await router.push({ name: destination })
    }
  } catch (error) {
    console.error('Google login error:', error)
    loginError.value =
      error?.message || 'Google login failed. Please try again.'
  } finally {
    isLoggingIn.value = false
  }
}

const openDemoSelector = async () => {
  showDemoSelector.value = true
  demoAccountsError.value = ''
  isLoadingAccounts.value = true

  try {
    const response = await authService.getDemoAccounts()
    demoAccounts.value = response.users || []
  } catch (error) {
    console.error('Load demo accounts error:', error)
    demoAccountsError.value =
      error?.message || 'Unable to load demo accounts. Please try again.'
  } finally {
    isLoadingAccounts.value = false
  }
}

const closeDemoSelector = () => {
  if (isLoggingIn.value) return
  showDemoSelector.value = false
}

const getInitials = (account) => {
  const first = account.firstName?.[0] || ''
  const last = account.lastName?.[0] || ''
  return (first + last).toUpperCase() || 'U'
}

const loginAsDemo = async (account) => {
  if (isLoggingIn.value) return

  loginError.value = ''
  isLoggingIn.value = true
  demoAccountsError.value = ''

  try {
    const user = await authService.loginDemo(account.id)
    const destination = roleRoutes[user.role]

    if (!destination) {
      authService.logout()
      throw new Error(`Dashboard for role "${user.role}" is not available yet.`)
    }

    showDemoSelector.value = false
    await router.push({ name: destination })
  } catch (error) {
    console.error('Demo login error:', error)
    demoAccountsError.value =
      error?.message || 'Unable to sign in with this demo account.'
  } finally {
    isLoggingIn.value = false
  }
}

const renderGoogleButton = async () => {
  await nextTick()

  if (
    !window.google?.accounts?.id ||
    !googleButtonRef.value ||
    googleInitialized
  ) {
    return
  }

  window.google.accounts.id.initialize({
    client_id: GOOGLE_CLIENT_ID,
    callback: handleGoogleCredential,
    auto_select: false,
    cancel_on_tap_outside: true,
  })

  window.google.accounts.id.renderButton(googleButtonRef.value, {
    type: 'standard',
    theme: 'outline',
    size: 'large',
    shape: 'rectangular',
    text: 'continue_with',
    width: 320,
    logo_alignment: 'left',
  })

  googleInitialized = true
}

const loadGoogleIdentityServices = () => {
  if (window.google?.accounts?.id) {
    renderGoogleButton()
    return
  }

  const existingScript = document.querySelector(
    'script[src="https://accounts.google.com/gsi/client"]'
  )

  if (existingScript) {
    existingScript.addEventListener('load', renderGoogleButton, { once: true })
    existingScript.addEventListener('error', () => {
      loginError.value = 'Unable to load Google Sign-In. Please refresh the page.'
    }, { once: true })
    return
  }

  googleScript = document.createElement('script')
  googleScript.src = 'https://accounts.google.com/gsi/client'
  googleScript.async = true
  googleScript.defer = true
  googleScript.onload = renderGoogleButton
  googleScript.onerror = () => {
    loginError.value = 'Unable to load Google Sign-In. Please check your connection.'
  }

  document.head.appendChild(googleScript)
}

onMounted(() => {
  loadingTimer = window.setTimeout(async () => {
    isLoading.value = false
    await nextTick()
    loadGoogleIdentityServices()
  }, 900)

  tick()
})

onUnmounted(() => {
  if (loadingTimer) {
    window.clearTimeout(loadingTimer)
  }

  if (rafId !== null) {
    window.cancelAnimationFrame(rafId)
  }
})
</script>

<style scoped>
@import url('https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;600;700&family=Playfair+Display:ital,wght@0,600;0,700;1,600&display=swap');

.fade-enter-active,
.fade-leave-active {
  transition: opacity 0.6s ease;
}

.fade-enter-from,
.fade-leave-to {
  opacity: 0;
}

.loader-wrapper {
  position: fixed;
  inset: 0;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  background-color: #FAFAFA;
  z-index: 9999;
}

.loader-ring {
  border: 4px solid rgba(59, 130, 246, 0.1);
  border-top: 4px solid #3B82F6;
  border-radius: 50%;
  width: 48px;
  height: 48px;
  animation: spin 1s linear infinite;
}

.loading-text {
  margin-top: 20px;
  color: #475569;
  font-family: 'DM Sans', sans-serif;
  font-weight: 500;
  font-size: 14px;
}

@keyframes wave {
  0%, 40%, 100% {
    transform: translateY(0);
  }
  20% {
    transform: translateY(-8px);
  }
}

.welcome-container {
  --navy: #0F172A;
  --accent: #3B82F6;
  --accent-glow: rgba(59, 130, 246, 0.4);
  --text-main: #0F172A;
  --text-muted: #475569;
  --text-hint: #94A3B8;
  --glass-bg: rgba(255, 255, 255, 0.65);
  --glass-border: rgba(255, 255, 255, 0.8);

  position: relative;
  min-height: 100vh;
  font-family: 'DM Sans', -apple-system, BlinkMacSystemFont, sans-serif;
  overflow: hidden;
  background-color: #FAFAFA;
}

.aurora-bg {
  position: absolute;
  inset: 0;
  z-index: 0;
  overflow: hidden;
}

.aurora-blob {
  position: absolute;
  border-radius: 50%;
  filter: blur(80px);
  opacity: 0.7;
  animation: floatAurora 20s cubic-bezier(0.4, 0, 0.2, 1) infinite alternate;
}

.blob-1 {
  background: #E0E7FF;
  width: 50vw;
  height: 50vw;
  top: -10%;
  left: -10%;
}

.blob-2 {
  background: #F3E8FF;
  width: 45vw;
  height: 45vw;
  bottom: -10%;
  right: -5%;
  animation-delay: -5s;
  animation-duration: 25s;
}

.blob-3 {
  background: #DBEAFE;
  width: 40vw;
  height: 40vw;
  top: 30%;
  left: 30%;
  animation-delay: -10s;
  animation-duration: 30s;
  opacity: 0.5;
}

.noise-overlay {
  position: absolute;
  inset: 0;
  background-image: url("data:image/svg+xml,%3Csvg viewBox='0 0 200 200' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='noiseFilter'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.85' numOctaves='3' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23noiseFilter)' opacity='0.03'/%3E%3C/svg%3E");
  pointer-events: none;
}

@keyframes floatAurora {
  0% { transform: translate(0, 0) scale(1); }
  50% { transform: translate(5%, 5%) scale(1.05); }
  100% { transform: translate(-5%, 10%) scale(0.95); }
}

.wrapper {
  position: relative;
  z-index: 10;
  display: grid;
  grid-template-columns: 1.2fr 1fr;
  gap: 100px;
  align-items: center;
  min-height: 100vh;
  max-width: 1280px;
  margin: 0 auto;
  padding: 0 40px;
}

.left {
  display: flex;
  flex-direction: column;
  justify-content: center;
}

.right {
  display: flex;
  align-items: center;
  justify-content: flex-end;
  position: relative;
}

.glass-panel {
  background: linear-gradient(135deg, var(--glass-bg), rgba(255, 255, 255, 0.4));
  backdrop-filter: blur(24px);
  -webkit-backdrop-filter: blur(24px);
  border: 1px solid var(--glass-border);
  box-shadow:
    0 4px 6px -1px rgba(0,0,0,0.02),
    0 10px 15px -3px rgba(0,0,0,0.03),
    0 24px 48px -12px rgba(15,23,42,0.08),
    inset 0 1px 1px rgba(255,255,255,1);
}

.parallax-layer { will-change: transform; }

.ring-layer {
  position: absolute;
  inset: 0;
  pointer-events: none;
  z-index: 0;
}

.deco-ring {
  position: absolute;
  border-radius: 50%;
  border: 1.5px solid rgba(99, 102, 241, 0.12);
}

.ring-lg {
  width: 340px;
  height: 340px;
  top: 50%;
  left: 50%;
  transform: translate(-50%, -50%);
}

.ring-md {
  width: 220px;
  height: 220px;
  top: 50%;
  left: 50%;
  transform: translate(-50%, -50%);
  border-color: rgba(139, 92, 246, 0.1);
}

.badge {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  background: #FFFFFF;
  border: 1px solid #E2E8F0;
  border-radius: 100px;
  padding: 6px 16px;
  font-size: 12px;
  font-weight: 600;
  letter-spacing: 0.05em;
  text-transform: uppercase;
  color: var(--navy);
  margin-bottom: 32px;
  width: fit-content;
  box-shadow: 0 2px 4px rgba(0,0,0,0.02);
}

.badge-dot {
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: var(--accent);
  box-shadow: 0 0 8px var(--accent-glow);
}

.headline {
  font-family: 'Playfair Display', serif;
  font-size: clamp(2.5rem, 4vw, 4rem);
  line-height: 1.1;
  font-weight: 700;
  color: #0F172A;
  margin-bottom: 24px;
}

.gradient-text {
  background: linear-gradient(135deg, #2563EB, #7C3AED);
  -webkit-background-clip: text;
  background-clip: text;
  -webkit-text-fill-color: transparent;
  display: inline-block;
  padding-bottom: 0.25em;
}

.sub {
  font-size: 1.25rem;
  line-height: 1.6;
  color: var(--text-muted);
  max-width: 560px;
  margin-bottom: 44px;
  font-weight: 400;
}

.btn-primary {
  display: inline-flex;
  align-items: center;
  gap: 10px;
  background: var(--accent);
  color: #fff;
  font-family: 'DM Sans', sans-serif;
  font-size: 16px;
  font-weight: 600;
  padding: 16px 32px;
  border-radius: 12px;
  border: 1px solid rgba(255,255,255,0.1);
  cursor: pointer;
  box-shadow:
    0 6px 16px var(--accent-glow),
    inset 0 1px 0 rgba(255,255,255,0.15);
  transition: all 0.3s cubic-bezier(0.16, 1, 0.3, 1);
}

.btn-primary:hover {
  transform: translateY(-2px);
  box-shadow:
    0 10px 24px var(--accent-glow),
    inset 0 1px 0 rgba(255,255,255,0.2);
  background: #2563EB;
}

.icon-arrow { transition: transform 0.3s cubic-bezier(0.16, 1, 0.3, 1); }
.btn-primary:hover .icon-arrow { transform: translateX(4px); }

.login-panel {
  width: 100%;
  max-width: 380px;
  border-radius: 24px;
  padding: 40px;
  position: relative;
  z-index: 5;
}

.card-logo {
  width: 76px;
  height: 54px;
  padding: 10px 14px;
  background: #061C90;
  border-radius: 14px;
  display: flex;
  align-items: center;
  justify-content: center;
  margin: 0 auto 20px;
  box-shadow: 0 8px 18px rgba(6, 28, 144, 0.22);
}

.adt-logo-img { width: 100%; height: 100%; object-fit: contain; }

.card-eyebrow {
  font-size: 12px;
  font-weight: 600;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  color: var(--text-hint);
  margin-bottom: 8px;
  text-align: center;
}

.card-title {
  font-family: 'DM Sans', sans-serif;
  font-size: 28px;
  font-weight: 700;
  color: var(--text-main);
  letter-spacing: -0.02em;
  text-align: center;
  width: 100%;
}

.card-title.waviy span { display: inline-block; }
.login-form { width: 100%; }

.divider-or {
  display: flex;
  align-items: center;
  gap: 12px;
  margin: 24px 0;
}

.divider-or::before,
.divider-or::after {
  content: '';
  flex: 1;
  height: 1px;
  background: #E2E8F0;
}

.divider-or span {
  font-size: 12px;
  font-weight: 500;
  color: var(--text-hint);
}

.button-loading {
  display: inline-flex;
  align-items: center;
  gap: 10px;
}

.spinner {
  width: 16px;
  height: 16px;
  border: 2px solid #E2E8F0;
  border-top-color: var(--text-main);
  border-radius: 50%;
  animation: spin 0.6s linear infinite;
}

@keyframes spin { to { transform: rotate(360deg); } }

.google-note {
  margin: 12px 0 0;
  text-align: center;
  font-size: 12px;
  line-height: 1.6;
  color: var(--text-hint);
}

.error-message {
  color: #DC2626;
  background: rgba(254, 226, 226, 0.65);
  border: 1px solid rgba(220, 38, 38, 0.12);
  border-radius: 8px;
  padding: 9px 12px;
}

.trust-badges {
  display: flex;
  flex-direction: column;
  gap: 10px;
  margin-top: 24px;
}

.trust-item {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 13px;
  font-weight: 500;
  color: var(--text-muted);
}

.trust-item svg { color: var(--text-hint); flex-shrink: 0; }

.privacy {
  margin-top: 24px;
  font-size: 12px;
  color: var(--text-hint);
  line-height: 1.5;
}

.privacy a {
  color: var(--text-muted);
  text-decoration: underline;
  text-underline-offset: 2px;
}

.privacy a:hover { color: var(--text-main); }

.animate-enter {
  opacity: 0;
  animation: framerEntrance 0.8s cubic-bezier(0.16, 1, 0.3, 1) forwards;
  animation-delay: var(--delay, 0s);
}

@keyframes framerEntrance {
  0% { opacity: 0; transform: translateY(20px) scale(0.98); }
  100% { opacity: 1; transform: translateY(0) scale(1); }
}

@media (max-width: 1024px) {
  .wrapper { grid-template-columns: 1fr; padding: 40px 20px; gap: 40px; }
  .left { align-items: center; text-align: center; }
  .right { justify-content: center; min-height: auto; }
  .login-panel { max-width: 420px; }
}

@media (max-width: 600px) {
  .wrapper { display: flex; flex-direction: column; padding: 35px 18px 28px; gap: 28px; min-height: auto; }
  .left { width: 100%; align-items: center; text-align: center; }
  .badge { font-size: 10px; padding: 6px 12px; margin-bottom: 22px; }
  .headline { font-size: clamp(30px, 8vw, 38px); line-height: 1.15; margin-bottom: 16px; }
  .sub { font-size: 14px; line-height: 1.7; max-width: 340px; margin-bottom: 24px; }
  .btn-primary { padding: 13px 22px; font-size: 14px; }
  .right { width: 100%; min-height: auto; }
  .ring-layer { display: none !important; }
  .login-panel { width: 100%; max-width: 420px; padding: 26px 22px; border-radius: 20px; }
  .card-title { font-size: 25px; }
}

@media (max-width: 380px) {
  .wrapper { padding: 28px 14px; }
  .headline { font-size: 1.9rem; }
  .login-panel { padding: 22px 18px; }
}

.google-button-wrapper {
  display: flex;
  justify-content: center;
  align-items: center;
  width: 100%;
  min-height: 44px;
  margin-top: 8px;
}

.login-description {
  margin: 0 0 10px;
  color: var(--text-muted);
  font-size: 13px;
  line-height: 1.6;
  text-align: center;
}

.login-progress {
  justify-content: center;
  margin-top: 12px;
  color: var(--text-muted);
  font-size: 13px;
}

.demo-entry { width: 100%; }

.btn-demo {
  width: 100%;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 10px;
  padding: 12px 16px;
  border: 1px solid #BFDBFE;
  border-radius: 12px;
  background: rgba(239, 246, 255, 0.8);
  color: #1D4ED8;
  font: 600 14px 'DM Sans', sans-serif;
  cursor: pointer;
  transition: all 0.2s ease;
}

.btn-demo:hover:not(:disabled) {
  background: #DBEAFE;
  border-color: #93C5FD;
  transform: translateY(-1px);
}

.btn-demo:disabled { opacity: 0.6; cursor: wait; }

.demo-modal-backdrop {
  position: fixed;
  inset: 0;
  z-index: 10000;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 20px;
  background: rgba(15, 23, 42, 0.48);
  backdrop-filter: blur(8px);
}

.demo-modal {
  width: min(100%, 560px);
  max-height: min(80vh, 720px);
  overflow: auto;
  padding: 24px;
  border: 1px solid rgba(255,255,255,0.85);
  border-radius: 22px;
  background: #FFFFFF;
  box-shadow: 0 24px 80px rgba(15,23,42,0.22);
}

.demo-modal-header {
  display: flex;
  justify-content: space-between;
  gap: 16px;
  align-items: flex-start;
}

.demo-modal-eyebrow {
  margin: 0 0 6px;
  color: #3B82F6;
  font-size: 10px;
  font-weight: 700;
  letter-spacing: 0.12em;
}

.demo-modal-header h3 { margin: 0; color: #0F172A; font-size: 22px; }
.demo-modal-subtitle { margin: 6px 0 0; color: #64748B; font-size: 13px; }

.demo-close {
  width: 34px;
  height: 34px;
  border: 0;
  border-radius: 50%;
  background: #F1F5F9;
  color: #334155;
  font-size: 24px;
  line-height: 1;
  cursor: pointer;
}

.demo-filters { display: flex; flex-wrap: wrap; gap: 7px; margin: 20px 0 14px; }

.demo-filter {
  padding: 7px 12px;
  border: 1px solid #E2E8F0;
  border-radius: 999px;
  background: #FFFFFF;
  color: #475569;
  font: 600 12px 'DM Sans', sans-serif;
  cursor: pointer;
}

.demo-filter.active {
  border-color: #3B82F6;
  background: #EFF6FF;
  color: #1D4ED8;
}

.demo-account-list { display: flex; flex-direction: column; gap: 8px; }

.demo-account {
  display: flex;
  align-items: center;
  gap: 11px;
  width: 100%;
  padding: 12px;
  border: 1px solid #E2E8F0;
  border-radius: 13px;
  background: #FFFFFF;
  text-align: left;
  cursor: pointer;
  transition: border-color 0.2s, background 0.2s;
}

.demo-account:hover:not(:disabled) { border-color: #93C5FD; background: #F8FBFF; }
.demo-account:disabled { opacity: 0.6; cursor: wait; }

.demo-avatar {
  display: grid;
  place-items: center;
  flex: 0 0 38px;
  width: 38px;
  height: 38px;
  border-radius: 12px;
  background: #DBEAFE;
  color: #1D4ED8;
  font-size: 12px;
  font-weight: 700;
}

.demo-account-info { display: flex; flex: 1; flex-direction: column; gap: 3px; min-width: 0; }
.demo-account-info strong { overflow: hidden; color: #0F172A; font-size: 13px; text-overflow: ellipsis; white-space: nowrap; }
.demo-account-info small { overflow: hidden; color: #64748B; font-size: 11px; text-overflow: ellipsis; white-space: nowrap; }

.demo-role-badge {
  padding: 5px 8px;
  border-radius: 999px;
  background: #F1F5F9;
  color: #475569;
  font-size: 10px;
  font-weight: 700;
  text-transform: capitalize;
}

.demo-account-arrow { color: #94A3B8; font-size: 22px; }

.demo-empty {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 10px;
  min-height: 100px;
  color: #64748B;
  font-size: 13px;
}

.demo-error {
  padding: 12px;
  border: 1px solid #FECACA;
  border-radius: 10px;
  background: #FEF2F2;
  color: #B91C1C;
  font-size: 13px;
}

.demo-modal-footnote {
  margin: 18px 0 0;
  color: #94A3B8;
  font-size: 11px;
  line-height: 1.5;
  text-align: center;
}

@media (max-width: 480px) {
  .demo-modal { padding: 18px; }
  .demo-role-badge { display: none; }
}
</style>