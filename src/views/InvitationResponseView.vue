<template>
  <main class="invitation-page">
    <div class="page-shell">
      <header class="page-header">
        <div class="brand">
          <div class="brand-mark"><v-icon icon="mdi-school-outline" size="25" /></div>
          <div class="brand-copy">
            <strong>Senior Project Management System</strong>
            <span>Project collaboration portal</span>
          </div>
        </div>
        <div class="secure-pill"><v-icon icon="mdi-shield-check-outline" size="16" /> Secure invitation</div>
      </header>

      <section v-if="loading" class="surface-card state-card" aria-live="polite">
        <div class="state-icon"><v-progress-circular indeterminate color="primary" size="30" /></div>
        <span class="eyebrow">PLEASE WAIT</span>
        <h1>Loading your invitation</h1>
        <p class="lead">We’re securely retrieving the project details.</p>
      </section>

      <section v-else-if="!invitationData" class="surface-card state-card" aria-live="assertive">
        <div class="state-icon warning"><v-icon icon="mdi-alert-circle-outline" size="30" /></div>
        <span class="eyebrow">INVITATION NOTICE</span>
        <h1>Invitation unavailable</h1>
        <p class="lead">{{ errorMessage || 'This invitation link is invalid or has expired.' }}</p>
        <button v-if="authService.isLoggedIn()" class="button button-secondary" @click="goToDashboard">Back to dashboard</button>
        <button v-else class="button button-primary" @click="goToLogin">Sign in</button>
      </section>

      <template v-else>
        <section v-if="viewState === 'pending'" class="surface-card invitation-card">
          <div class="invitation-heading">
            <div class="heading-icon"><v-icon icon="mdi-email-check-outline" size="27" /></div>
            <div class="heading-copy">
              <div class="eyebrow">YOU’RE INVITED</div>
              <h1>Join this senior project</h1>
            </div>
            <span class="status-pill"><span class="status-dot"></span> Awaiting response</span>
          </div>
          <p class="lead invitation-lead">You’ve been invited to collaborate on a senior project. Review the details below before responding.</p>

          <section class="project-panel">
            <div class="panel-heading">
              <span class="panel-icon"><v-icon icon="mdi-folder-outline" size="18" /></span>
              <span>PROJECT INFORMATION</span>
              <span class="project-year">Academic year {{ invitation.academicYear }}</span>
            </div>
            <div class="project-title-block">
              <h2>{{ invitation.projectName }}</h2>
              <p v-if="invitation.projectNameTH && invitation.projectNameEN" class="project-subtitle">{{ invitation.projectNameTH }}</p>
            </div>
            <div class="detail-grid">
              <div class="detail-item"><span>Project reference</span><strong>{{ invitation.projectId }}</strong></div>
              <div class="detail-item"><span>Academic year</span><strong>{{ invitation.academicYear }}</strong></div>
              <div class="detail-item"><span>Invited by</span><strong class="person"><span class="avatar">{{ inviterInitials }}</span>{{ invitation.inviter }}</strong></div>
              <div class="detail-item"><span>Your role</span><strong><v-icon icon="mdi-account-outline" size="16" /> {{ invitation.role }}</strong></div>
            </div>
          </section>

          <div class="notice">
            <v-icon icon="mdi-information-outline" size="20" />
            <div><strong>Before you accept</strong><p>By accepting, you agree to participate in this project as a team member. Your response will be saved to the system.</p></div>
          </div>

          <div v-if="accountMismatch" class="account-notice" role="alert">
            <v-icon icon="mdi-account-alert-outline" size="21" />
            <div class="account-copy">
              <strong>This invitation belongs to another account</strong>
              <span>Signed in as {{ currentAccountLabel }}. Please switch to the invited student account to respond.</span>
              <button class="text-button" @click="switchAccount">Switch account</button>
            </div>
          </div>

          <div v-if="errorMessage" class="inline-error" role="alert"><v-icon icon="mdi-alert-circle-outline" size="18" />{{ errorMessage }}</div>

          <div class="action-area">
            <div class="action-copy">
              <strong>{{ accountMismatch ? 'Wrong account?' : authService.isLoggedIn() ? 'Ready to respond?' : 'Continue when you’re ready' }}</strong>
              <span>{{ accountMismatch ? 'Your invitation is safe. Switch accounts to continue.' : authService.isLoggedIn() ? 'Confirm whether you would like to join this team.' : 'Sign in with the invited account to accept or decline.' }}</span>
            </div>
            <div class="actions">
              <button v-if="!authService.isLoggedIn()" class="button button-primary button-accept" :disabled="submitting" @click="goToLogin">Sign in to respond <v-icon icon="mdi-arrow-right" size="18" /></button>
              <template v-else-if="!accountMismatch">
                <button class="button button-secondary" :disabled="submitting" @click="respond('declined')">Decline</button>
                <button class="button button-primary button-accept" :disabled="submitting" @click="respond('accepted')">
                  <v-progress-circular v-if="submitting" indeterminate size="17" width="2" color="white" />
                  <template v-else>Accept invitation <v-icon icon="mdi-arrow-right" size="18" /></template>
                </button>
              </template>
            </div>
          </div>
          <div class="card-footer"><v-icon icon="mdi-lock-outline" size="15" /> Your response is securely processed by Senior Project Management System.</div>
        </section>

        <section v-else class="surface-card result-card" aria-live="polite">
          <div class="result-icon" :class="viewState === 'accepted' ? 'accepted' : 'declined'"><v-icon :icon="viewState === 'accepted' ? 'mdi-check' : 'mdi-close'" size="35" /></div>
          <span class="eyebrow">INVITATION RESPONSE SAVED</span>
          <h1>{{ viewState === 'accepted' ? 'You’re on the team!' : 'Invitation declined' }}</h1>
          <p class="lead">{{ viewState === 'accepted' ? 'Your invitation has been accepted. You can continue to your student dashboard.' : 'Your response has been saved. The project team will see that you declined the invitation.' }}</p>
          <div class="result-project"><span>PROJECT</span><strong>{{ invitation.projectName }}</strong><small v-if="invitation.projectNameTH">{{ invitation.projectNameTH }}</small></div>
          <button class="button button-primary result-button" @click="goToDashboard">{{ viewState === 'accepted' ? 'Go to dashboard' : 'Back to dashboard' }} <v-icon icon="mdi-arrow-right" size="18" /></button>
        </section>
      </template>

      <footer class="page-footer"><v-icon icon="mdi-shield-lock-outline" size="16" /> <span>Secure Project Invitation</span><span class="footer-dot">·</span><span>Do not share your invitation link</span></footer>
    </div>
  </main>
</template>

<script setup>
import { computed, onMounted, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { invitationAPI } from '@/services/api'
import { authService } from '@/services/authService'

const route = useRoute()
const router = useRouter()
const invitationToken = String(route.params.token || '')
const loading = ref(true)
const submitting = ref(false)
const errorMessage = ref('')
const invitationData = ref(null)
const accountMismatch = ref(false)
const currentAccountLabel = ref('another account')

const viewState = computed(() => invitationData.value?.status || 'pending')
const invitation = computed(() => {
  const data = invitationData.value || {}
  const project = data.project || {}
  const inviter = data.inviter || {}
  return {
    projectName: project.projectNameEN || project.projectNameTH || 'Untitled project',
    projectNameEN: project.projectNameEN || '',
    projectNameTH: project.projectNameTH || '',
    projectId: project.projectCode || project.id || project._id || '-',
    academicYear: project.academicYear || '-',
    inviter: [inviter.firstName, inviter.lastName].filter(Boolean).join(' ') || inviter.studentId || 'Project leader',
    role: 'Team Member',
  }
})
const inviterInitials = computed(() => invitation.value.inviter.split(/\s+/).filter(Boolean).slice(0, 2).map(part => part[0].toUpperCase()).join('') || 'SP')

async function checkAccount(data) {
  accountMismatch.value = false
  if (!authService.isLoggedIn()) return
  let user = authService.getUser()
  if (!user?._id && !user?.id) {
    try { user = await authService.getMe() } catch { return }
  }
  const currentId = user?._id || user?.id
  if (currentId && String(currentId) !== String(data.invitedUserId)) {
    accountMismatch.value = true
    currentAccountLabel.value = user?.studentId || user?.email || 'another account'
  }
}

async function loadInvitation() {
  if (!invitationToken) {
    errorMessage.value = 'The invitation link is missing its token.'
    loading.value = false
    return
  }
  loading.value = true
  errorMessage.value = ''
  try {
    // This endpoint is intentionally public: visitors can preview the invitation before signing in.
    const result = await invitationAPI.getByToken(invitationToken)
    if (!result?.data) throw new Error('The invitation details could not be found.')
    invitationData.value = result.data
    await checkAccount(result.data)
  } catch (error) {
    errorMessage.value = error.message || 'Unable to load this invitation.'
  } finally {
    loading.value = false
  }
}

function goToLogin() {
  router.push({ name: 'welcome', query: { redirect: route.fullPath } })
}
function switchAccount() {
  authService.logout()
  router.push({ name: 'welcome', query: { redirect: route.fullPath } })
}

async function respond(choice) {
  if (submitting.value || viewState.value !== 'pending') return
  if (!authService.isLoggedIn()) return goToLogin()
  if (accountMismatch.value) return switchAccount()
  submitting.value = true
  errorMessage.value = ''
  try {
    const result = choice === 'accepted'
      ? await invitationAPI.acceptByToken(invitationToken)
      : await invitationAPI.rejectByToken(invitationToken)
    invitationData.value = { ...invitationData.value, status: result?.data?.status || choice }
  } catch (error) {
    errorMessage.value = error.message || 'Unable to save your response.'
  } finally {
    submitting.value = false
  }
}

function goToDashboard() {
  router.push({ name: 'invitee-dashboard' })
}

onMounted(loadInvitation)
</script>

<style scoped>
*{box-sizing:border-box}
.invitation-page{--navy:#253b6e;--blue:#315fe8;--ink:#18243a;--muted:#71809a;min-height:100vh;width:100%;padding:30px 22px 26px;color:var(--ink);background:radial-gradient(ellipse at 7% 4%,rgba(49,95,232,.07),transparent 34%),radial-gradient(ellipse at 95% 92%,rgba(49,95,232,.045),transparent 28%),#f5f7fb;font-family:'Plus Jakarta Sans','Noto Sans Thai',sans-serif}
.page-shell{width:100%;max-width:900px;margin:0 auto}.page-header{display:flex;align-items:center;justify-content:space-between;gap:16px;margin:0 2px 22px}.brand{display:flex;align-items:center;gap:12px;min-width:0}.brand-mark{width:44px;height:44px;display:grid;place-items:center;flex:none;color:var(--navy);background:#fff;border:1px solid #e4eaf4;border-radius:13px;box-shadow:0 4px 14px rgba(37,59,110,.05)}.brand-copy{display:flex;flex-direction:column;gap:3px}.brand-copy strong{font-size:13px;color:#263957;font-weight:800}.brand-copy span{font-size:10px;color:#8b98ac}.secure-pill{display:flex;align-items:center;gap:7px;padding:8px 12px;border:1px solid #e3e9f2;background:rgba(255,255,255,.85);border-radius:999px;color:#617493;font-size:10px;font-weight:700;white-space:nowrap}
.surface-card{width:100%;padding:clamp(25px,4.5vw,44px);background:#fff;border:1px solid #e3e9f2;border-radius:22px;box-shadow:0 18px 55px rgba(29,48,85,.065),0 2px 8px rgba(29,48,85,.025)}.invitation-heading{display:flex;align-items:center;gap:15px}.heading-icon,.state-icon{width:55px;height:55px;display:grid;place-items:center;flex:none;color:var(--blue);background:#edf2ff;border:1px solid #e3eaff;border-radius:16px}.heading-copy{min-width:0}.eyebrow{margin-bottom:6px;color:#6079ae;font-size:10px;font-weight:800;letter-spacing:1.35px}.heading-copy h1,h1{margin:0;color:var(--ink);font-size:clamp(25px,3.5vw,33px);font-weight:800;letter-spacing:-1px;line-height:1.25}.status-pill{display:flex;align-items:center;gap:7px;margin-left:auto;padding:8px 11px;border:1px solid #f2e6c9;border-radius:999px;background:#fff9eb;color:#8a641c;font-size:10px;font-weight:700;white-space:nowrap}.status-dot{width:6px;height:6px;background:#d69a27;border-radius:50%}.lead{color:var(--muted);font-size:13px;line-height:1.85}.invitation-lead{max-width:690px;margin:17px 0 25px}.project-panel{padding:22px 23px 21px;background:linear-gradient(145deg,#fafbff,#f6f8fd);border:1px solid #e5eaf4;border-radius:17px}.panel-heading{display:flex;align-items:center;gap:9px;color:#7183a3;font-size:10px;font-weight:800;letter-spacing:1.05px}.panel-icon{width:29px;height:29px;display:grid;place-items:center;color:var(--blue);background:#eaf0ff;border-radius:9px}.project-year{margin-left:auto;color:#8290a7;font-size:10px;font-weight:600;letter-spacing:0}.project-title-block{margin:15px 0 21px}.project-title-block h2{margin:0;color:var(--navy);font-size:clamp(17px,2.4vw,21px);font-weight:800;line-height:1.5;overflow-wrap:anywhere}.project-subtitle{margin:5px 0 0;color:#7b89a1;font-family:'Noto Sans Thai',sans-serif;font-size:12px;line-height:1.7}.detail-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:19px 24px;padding-top:18px;border-top:1px solid #e7ebf3}.detail-item{display:flex;flex-direction:column;gap:7px;min-width:0}.detail-item>span{color:#8a98ae;font-size:11px}.detail-item strong{display:flex;align-items:center;gap:8px;color:#34445f;font-size:12px;font-weight:750;line-height:1.55;overflow-wrap:anywhere}.person{min-width:0}.avatar{width:27px;height:27px;display:grid;place-items:center;flex:none;border-radius:50%;background:#e7edff;color:#315fe8;font-size:9px;font-weight:800}.notice,.account-notice{display:flex;align-items:flex-start;gap:12px;margin-top:17px;padding:15px 17px;border-radius:13px}.notice{color:#536b98;background:#f0f4ff;border:1px solid #e1e9ff}.notice>div{min-width:0}.notice strong,.account-copy strong{display:block;margin-bottom:3px;font-size:11px;font-weight:800}.notice p{margin:0;color:#61769e;font-size:11px;line-height:1.75}.account-notice{color:#795a22;background:#fff9eb;border:1px solid #f3e7c9}.account-copy{display:flex;flex-direction:column;gap:4px}.account-copy span{font-size:11px;line-height:1.6}.text-button{align-self:flex-start;padding:2px 0;border:0;background:none;color:#315fe8;font:inherit;font-size:11px;font-weight:700;cursor:pointer;text-decoration:underline}.action-area{display:flex;align-items:center;justify-content:space-between;gap:18px;margin-top:24px}.action-copy{display:flex;flex-direction:column;gap:4px}.action-copy strong{color:#34445f;font-size:12px;font-weight:800}.action-copy span{color:#8a97aa;font-size:10px;line-height:1.5}.actions{display:flex;align-items:center;gap:10px}.button{min-height:45px;display:inline-flex;align-items:center;justify-content:center;gap:9px;padding:0 18px;border:1px solid transparent;border-radius:11px;font-family:inherit;font-size:12px;font-weight:800;cursor:pointer;transition:all .18s ease}.button:disabled{opacity:.62;cursor:not-allowed}.button-primary{color:#fff;background:linear-gradient(135deg,#253b6e,#315fe8);box-shadow:0 6px 16px rgba(37,59,110,.18)}.button-primary:hover:not(:disabled){transform:translateY(-1px);box-shadow:0 8px 19px rgba(37,59,110,.24)}.button-secondary{color:#64728a;background:#fff;border-color:#dfe5ef}.button-secondary:hover:not(:disabled){color:#b14f5a;background:#fff8f8;border-color:#f0d8dc}.button-accept{min-width:185px}.inline-error{display:flex;align-items:center;gap:8px;margin-top:14px;padding:11px 13px;color:#a43d49;background:#fff4f4;border:1px solid #f4dede;border-radius:10px;font-size:11px}.card-footer{display:flex;align-items:center;justify-content:center;gap:7px;margin-top:22px;padding-top:16px;color:#98a4b7;border-top:1px solid #edf0f5;font-size:10px;text-align:center}.state-card{display:flex;flex-direction:column;align-items:flex-start;justify-content:center;min-height:330px}.state-icon{margin-bottom:22px}.state-icon.warning{color:#c18425;background:#fff7e8;border-color:#f5e9ce}.state-card .lead{max-width:610px;margin:13px 0 23px}.result-card{display:flex;flex-direction:column;align-items:center;text-align:center;padding-top:42px;padding-bottom:38px}.result-icon{width:66px;height:66px;display:grid;place-items:center;margin-bottom:22px;border-radius:20px}.result-icon.accepted{color:#168653;background:#e8f7ef;border:1px solid #d8f0e3}.result-icon.declined{color:#c24f5a;background:#fff0f1;border:1px solid #f8dfe1}.result-card .lead{max-width:570px;margin:12px auto 22px}.result-project{width:100%;max-width:540px;display:flex;flex-direction:column;gap:7px;padding:18px 20px;background:#f7f9fd;border:1px solid #e6ebf3;border-radius:13px;text-align:left}.result-project span{color:#8a98ae;font-size:10px;font-weight:800;letter-spacing:1px}.result-project strong{color:#2c426b;font-size:14px;line-height:1.55}.result-project small{color:#8290a7;font-family:'Noto Sans Thai',sans-serif}.result-button{min-width:205px;margin-top:22px}.page-footer{display:flex;justify-content:center;align-items:center;flex-wrap:wrap;gap:8px;margin-top:21px;color:#9aa6b8;font-size:10px;text-align:center}.footer-dot{color:#c1c9d5}
@media(max-width:650px){.invitation-page{padding:20px 13px}.page-header{align-items:flex-start}.brand-copy strong{font-size:11px}.secure-pill{font-size:9px;padding:7px 9px}.surface-card{padding:24px 18px;border-radius:18px}.invitation-heading{align-items:flex-start;flex-wrap:wrap}.status-pill{margin-left:0}.detail-grid{grid-template-columns:1fr;gap:15px}.project-panel{padding:18px}.project-year{font-size:9px}.action-area{align-items:stretch;flex-direction:column}.actions{width:100%;flex-direction:column-reverse}.actions .button{width:100%}.button-accept{min-width:0}.card-footer{line-height:1.6}.page-footer{line-height:1.7}}
</style>
