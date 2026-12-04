
<template>
  <div class="invitee-dashboard">

    <div class="dashboard-container">
      <div v-if="loading" class="content-card">{{ t('loadingProject') }}</div>
      <div v-else-if="errorMessage" class="content-card">{{ errorMessage }} <button @click="loadDashboard">{{ t('tryAgain') }}</button></div>
      <template v-else>

      <!-- WELCOME -->
      <section class="welcome-section">
        <div>
          <div class="eyebrow">{{ t('studentWorkspace') }}</div>

          <h1>
            Welcome,
            <span class="name-highlight">{{ student.name }}</span>!
          </h1>

          <p class="welcome-subtitle">
            You are now part of a senior project team.
            Let's get started with your project journey.
          </p>
        </div>

        <div class="avatar">
          <v-icon icon="mdi-account" size="34" />
        </div>
      </section>

      <!-- ACCEPTED MESSAGE -->
      <section class="success-banner">
        <div class="success-icon">
          <v-icon icon="mdi-check-circle" size="25" />
        </div>

        <div>
          <h3>{{ t('invitationAccepted') }}</h3>
          <p>
            {{ t('invitationJoinedAs') }}
            {{ invitation.role }}.
          </p>
        </div>

        <v-chip
          color="success"
          variant="tonal"
          size="small"
          class="accepted-chip"
        >
          Accepted
        </v-chip>
      </section>

      <!-- PROFILE -->
      <section class="content-card">
        <div class="card-heading">
          <div class="heading-icon">
            <v-icon icon="mdi-account-circle-outline" />
          </div>

          <div>
            <h2>{{ t('myProfile') }}</h2>
            <p>{{ t('studentInformation') }}</p>
          </div>
        </div>

        <div class="profile-grid">

          <div class="info-item">
            <span>{{ t('fullName') }}</span>
            <strong>{{ student.name }}</strong>
          </div>

          <div class="info-item">
            <span>{{ t('studentId') }}</span>
            <strong>{{ student.studentId }}</strong>
          </div>

          <div class="info-item">
            <span>Email</span>
            <strong>{{ student.email }}</strong>
          </div>

          <div class="info-item">
            <span>{{ t('projectRole') }}</span>
            <strong>{{ invitation.role }}</strong>
          </div>

        </div>
      </section>

      <!-- PROJECT -->
      <section class="content-card">

        <div class="card-heading">
          <div class="heading-icon">
            <v-icon icon="mdi-folder-outline" />
          </div>

          <div>
            <h2>{{ t('myProject') }}</h2>
            <p>{{ t('joinedProject') }}</p>
          </div>
        </div>

        <div class="project-overview">

          <div class="project-top">
            <div>
              <div class="project-label">{{ t('seniorProject') }}</div>

              <h3>{{ invitation.projectName }}</h3>

              <p>
                {{ invitation.projectId }}
                <span>·</span>
                {{ t('academicYear') }} {{ invitation.academicYear }}
              </p>
            </div>

            <v-chip color="success" variant="tonal">
              Active Member
            </v-chip>
          </div>

          <v-divider class="my-5" />

          <div class="project-info-grid">

            <div class="info-item">
              <span>{{ t('projectLeader') }}</span>
              <strong>{{ invitation.inviter }}</strong>
            </div>

            <div class="info-item">
              <span>{{ t('myPosition') }}</span>
              <strong>{{ invitation.role }}</strong>
            </div>

            <div class="info-item">
              <span>{{ t('invitationStatus') }}</span>
              <strong class="accepted-text">
                <v-icon icon="mdi-check-circle" size="17" />
                Accepted
              </strong>
            </div>

          </div>

          <button
            class="details-button"
            @click="showDetails = !showDetails"
          >
            <v-icon
              :icon="showDetails
                ? 'mdi-chevron-up'
                : 'mdi-chevron-down'"
            />

            {{ showDetails ? 'Hide Details' : 'View Project Details' }}
          </button>

          <div v-if="showDetails" class="project-details">
            <h4>{{ t('aboutProject') }}</h4>

            <p>
              You are a member of {{ invitation.projectName }}.
              {{ t('invitationAcceptedMessage') }}
            </p>

            <div class="detail-line">
              <span>{{ t('projectId') }}</span>
              <strong>{{ invitation.projectId }}</strong>
            </div>

            <div class="detail-line">
              <span>{{ t('academicYear') }}</span>
              <strong>{{ invitation.academicYear }}</strong>
            </div>

            <div class="detail-line">
              <span>{{ t('projectLeader') }}</span>
              <strong>{{ invitation.inviter }}</strong>
            </div>
          </div>

        </div>
      </section>

      <!-- GETTING STARTED -->
      <section class="getting-started-card">
        <div class="getting-icon">
          <v-icon icon="mdi-lightbulb-on-outline" size="28" />
        </div>

        <div>
          <h3>{{ t('gettingStarted') }}</h3>

          <p>
            Your project participation has been confirmed.
            You can check your project information and stay updated
            on future project activities here.
          </p>
        </div>
      </section>

      <div class="demo-footer">
        Project information is synced with the Senior Project System.
      </div>

      </template>
    </div>
  </div>
</template>

<script setup>
import { computed, onMounted, ref } from 'vue'
import { projectAPI } from '@/services/api'
import { authService } from '@/services/authService'
import { t } from '@/plugins/i18n'

const loading = ref(true)
const errorMessage = ref('')
const projectData = ref(null)
const currentUser = ref(authService.getUser() || {})
const showDetails = ref(false)

const student = computed(() => ({
  name: [currentUser.value.firstName, currentUser.value.lastName].filter(Boolean).join(' ') || 'Student',
  studentId: currentUser.value.studentId || '-',
  email: currentUser.value.email || '-',
}))
const invitation = computed(() => {
  const p = projectData.value || {}
  const leader = p.leader || {}
  const name = [leader.firstName, leader.lastName].filter(Boolean).join(' ')
  const me = (p.members || []).find(m => String(m.user?._id || m.user) === String(currentUser.value._id || currentUser.value.id))
  return {
    projectName: p.projectNameEN || p.projectNameTH || 'Project',
    projectId: p.projectCode || p.projectId || p._id || '-',
    academicYear: p.academicYear || '-',
    inviter: name || leader.studentId || '-',
    role: String(p.leader?._id || p.leader) === String(currentUser.value._id || currentUser.value.id)
      ? t('projectLeader')
      : (me?.role === 'leader' ? t('projectLeader') : 'Team Member'),
  }
})

async function loadDashboard() {
  loading.value = true
  errorMessage.value = ''
  try {
    if (!currentUser.value._id && !currentUser.value.id) currentUser.value = await authService.getMe()
    const result = await projectAPI.getMine()
    projectData.value = result?.data || null
    if (!projectData.value) errorMessage.value = t('inviteeProjectMissing')
  } catch (error) {
    errorMessage.value = error.message || t('loadProjectError')
  } finally { loading.value = false }
}
onMounted(loadDashboard)
</script>

<style scoped>
* {
  box-sizing: border-box;
}

.invitee-dashboard {
  min-height: 100%;
  width: 100%;
  padding: 42px 24px 35px;
  background:
    radial-gradient(
      circle at 5% 10%,
      rgba(79,70,229,.06),
      transparent 30%
    ),
    #f7f8fc;
  color: #172033;
  font-family: 'Plus Jakarta Sans', sans-serif;
}

.dashboard-container {
  max-width: 1050px;
  width: 100%;
  margin: 0 auto;
}

.welcome-section {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 25px;
  margin-bottom: 27px;
}

.eyebrow {
  color: #6478a6;
  font-size: 11px;
  font-weight: 800;
  letter-spacing: 1.4px;
  margin-bottom: 9px;
}

.welcome-section h1 {
  font-size: clamp(25px, 4vw, 34px);
  font-weight: 800;
  letter-spacing: -1px;
  color: #172033;
  line-height: 1.4;
  margin: 0 0 8px;
}

.name-highlight {
  color: #4f46e5;
}

.welcome-subtitle {
  color: #8490a5;
  font-size: 13px;
  line-height: 1.8;
  margin: 0;
  max-width: 620px;
}

.avatar {
  width: 62px;
  height: 62px;
  border-radius: 18px;
  flex-shrink: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  background: #eef0ff;
  color: #4f46e5;
}

.success-banner {
  display: flex;
  align-items: center;
  gap: 15px;
  padding: 18px 20px;
  margin-bottom: 22px;
  background: #effaf3;
  border: 1px solid #d9f1e1;
  border-radius: 15px;
}

.success-icon {
  width: 42px;
  height: 42px;
  border-radius: 12px;
  background: #ddf5e6;
  color: #159653;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}

.success-banner h3 {
  font-size: 14px;
  color: #176d43;
  font-weight: 800;
  margin: 0 0 5px;
}

.success-banner p {
  color: #59836d;
  font-size: 12px;
  line-height: 1.6;
  margin: 0;
}

.accepted-chip {
  margin-left: auto;
  flex-shrink: 0;
}

.content-card {
  background: #ffffff;
  border: 1px solid #e9edf5;
  border-radius: 18px;
  padding: 25px;
  margin-bottom: 20px;
  box-shadow: 0 8px 28px rgba(37,59,110,.04);
}

.card-heading {
  display: flex;
  align-items: center;
  gap: 13px;
  margin-bottom: 23px;
}

.heading-icon {
  width: 43px;
  height: 43px;
  background: #eef0ff;
  color: #4f46e5;
  border-radius: 12px;
  display: flex;
  align-items: center;
  justify-content: center;
}

.card-heading h2 {
  font-size: 16px;
  font-weight: 800;
  color: #253b6e;
  margin: 0 0 4px;
}

.card-heading p {
  color: #9aa5b7;
  font-size: 11px;
  margin: 0;
}

.profile-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 22px 25px;
}

.info-item {
  display: flex;
  flex-direction: column;
  gap: 7px;
  min-width: 0;
}

.info-item span {
  color: #929db0;
  font-size: 11px;
  font-weight: 500;
}

.info-item strong {
  color: #34435e;
  font-size: 13px;
  font-weight: 700;
  overflow-wrap: anywhere;
}

.project-overview {
  background: #fafbff;
  border: 1px solid #edf0f8;
  border-radius: 15px;
  padding: 22px;
}

.project-top {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  gap: 18px;
}

.project-label {
  color: #8c9ab4;
  font-size: 10px;
  letter-spacing: 1.2px;
  font-weight: 800;
  margin-bottom: 9px;
}

.project-top h3 {
  color: #253b6e;
  font-size: 19px;
  font-weight: 800;
  margin: 0 0 8px;
}

.project-top p {
  color: #909db1;
  font-size: 11px;
  margin: 0;
}

.project-top p span {
  margin: 0 5px;
}

.project-info-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 20px;
  margin-bottom: 22px;
}

.accepted-text {
  color: #159653 !important;
  display: inline-flex;
  align-items: center;
  gap: 5px;
}

.details-button {
  display: inline-flex;
  align-items: center;
  gap: 7px;
  padding: 11px 16px;
  background: #eef0ff;
  color: #4f46e5;
  border: 1px solid #e1e4ff;
  border-radius: 10px;
  font-family: inherit;
  font-size: 12px;
  font-weight: 700;
  cursor: pointer;
  transition: .2s;
}

.details-button:hover {
  background: #e5e7ff;
}

.project-details {
  margin-top: 17px;
  padding: 18px;
  background: #ffffff;
  border: 1px solid #e9edf5;
  border-radius: 12px;
  color: #66758e;
}

.project-details h4 {
  color: #253b6e;
  font-size: 13px;
  margin: 0 0 9px;
}

.project-details p {
  font-size: 12px;
  line-height: 1.8;
  margin: 0 0 15px;
}

.detail-line {
  display: flex;
  justify-content: space-between;
  gap: 15px;
  padding: 10px 0;
  border-top: 1px solid #edf0f6;
  font-size: 11px;
}

.detail-line span {
  color: #929db0;
}

.detail-line strong {
  color: #34435e;
  text-align: right;
  overflow-wrap: anywhere;
}

.getting-started-card {
  display: flex;
  align-items: flex-start;
  gap: 15px;
  background: #ffffff;
  border: 1px solid #e9edf5;
  border-radius: 16px;
  padding: 22px;
}

.getting-icon {
  width: 45px;
  height: 45px;
  flex-shrink: 0;
  border-radius: 12px;
  background: #fff6e6;
  color: #d99a31;
  display: flex;
  align-items: center;
  justify-content: center;
}

.getting-started-card h3 {
  font-size: 14px;
  font-weight: 800;
  color: #253b6e;
  margin: 0 0 7px;
}

.getting-started-card p {
  color: #8490a5;
  font-size: 12px;
  line-height: 1.8;
  margin: 0;
}

.demo-footer {
  text-align: center;
  color: #a0aabc;
  font-size: 10px;
  margin-top: 25px;
}

@media (max-width: 650px) {
  .invitee-dashboard {
    padding: 25px 14px;
  }

  .welcome-section {
    align-items: flex-start;
  }

  .welcome-section h1 {
    font-size: 25px;
  }

  .success-banner {
    flex-wrap: wrap;
  }

  .accepted-chip {
    margin-left: 57px;
  }

  .content-card {
    padding: 19px;
  }

  .profile-grid {
    grid-template-columns: 1fr;
    gap: 17px;
  }

  .project-info-grid {
    grid-template-columns: 1fr;
    gap: 17px;
  }

  .project-top {
    flex-direction: column;
  }

  .getting-started-card {
    padding: 17px;
  }
}


/* Additional responsive refinements */
@media (max-width: 480px) {
  .invitee-dashboard { padding: 18px 10px 28px; }
  .dashboard-container { width: 100%; }
  .welcome-section { gap: 10px; }
  .welcome-section h1 { font-size: clamp(21px, 6vw, 25px); overflow-wrap: anywhere; }
  .welcome-subtitle { font-size: 12px; }
  .avatar { width: 46px; height: 46px; border-radius: 13px; }
  .success-banner { padding: 14px; gap: 10px; }
  .success-banner > div:nth-child(2) { flex: 1; min-width: 0; }
  .success-banner h3 { font-size: 12px; line-height: 1.5; }
  .success-banner p { font-size: 11px; }
  .accepted-chip { margin-left: 52px; }
  .content-card { padding: 16px 13px; border-radius: 15px; }
  .project-overview { padding: 15px 12px; }
  .project-top h3 { font-size: 16px; overflow-wrap: anywhere; }
  .project-top { gap: 12px; }
  .detail-line { align-items: flex-start; }
  .detail-line strong { max-width: 58%; }
  .getting-started-card { gap: 11px; padding: 15px 13px; }
  .getting-started-card p { font-size: 11px; }
}
</style>
