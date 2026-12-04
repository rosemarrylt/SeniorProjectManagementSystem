<template>
  <div class="dashboard-wrapper">
    <div class="bg-mesh">
      <div class="blob blob-1"></div>
      <div class="blob blob-2"></div>
      <div class="blob blob-3"></div>
      <div class="blob blob-4"></div>
    </div>

    <div class="container-content">

      <!-- ═══════════════════════════════════════════════ -->
      <!-- FORM VIEW                                       -->
      <!-- ═══════════════════════════════════════════════ -->
      <template v-if="!submitted">
        <button class="btn-back" :class="{ visible: mounted }" @click="$router.back()">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
            <path d="M19 12H5M12 5l-7 7 7 7"/>
          </svg>
          Back
        </button>

        <div class="form-card" :class="{ visible: mounted }">
          <div class="form-header">
            <div class="form-header-icon">
              <svg width="26" height="26" viewBox="0 0 24 24" fill="currentColor">
                <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm5 11h-4v4h-2v-4H7v-2h4V7h2v4h4v2z"/>
              </svg>
            </div>
            <div>
              <h1 class="form-title">{{ t('createNewProject') }}</h1>
              <p class="form-subtitle">{{ t('createProjectSubtitle') }}</p>
            </div>
          </div>

          <div class="divider"></div>

          <div class="form-body">
            <div class="input-group" style="--delay: 0.05s">
              <label class="field-label">
                <span class="label-dot dot-blue"></span>
                {{ t('projectName') }} <span class="lang-badge">EN</span>
              </label>
              <div class="input-wrap">
                <input type="text" v-model="form.nameEn" @input="filterProjectNameInput($event, 'nameEn')" :placeholder="t('enterProjectNameEnglish')" :class="{ filled: form.nameEn }" />
                <div class="input-underline"></div>
              </div>
            </div>

            <div class="input-group" style="--delay: 0.1s">
              <label class="field-label">
                <span class="label-dot dot-indigo"></span>
                {{ t('projectName') }} <span class="lang-badge lang-th">TH</span>
              </label>
              <div class="input-wrap">
                <input type="text" v-model="form.nameTh" @input="filterProjectNameInput($event, 'nameTh')" :placeholder="t('enterProjectNameThai')" :class="{ filled: form.nameTh }" />
                <div class="input-underline"></div>
              </div>
            </div>

            <div class="input-group" style="--delay: 0.11s">
              <label class="field-label">
                <span class="label-dot dot-blue"></span>
                {{ t('description') }}
              </label>
              <div class="input-wrap">
                <textarea
                  v-model="form.description"
                  class="description-input"
                  rows="4"
                  :placeholder="t('describeProject')"
                ></textarea>
              </div>
            </div>

            <div class="input-group" style="--delay: 0.115s">
              <label class="field-label">
                <span class="label-dot dot-indigo"></span>
                {{ t('academicYear') }}
              </label>
              <div class="input-wrap">
                <input
                  type="number"
                  v-model.number="form.academicYear"
                  min="2000"
                  max="2100"
                  :placeholder="t('enterAcademicYear')"
                  :class="{ filled: form.academicYear }"
                />
              </div>
              <p class="optional-hint">{{ t('academicYearGregorianHint') }}</p>
            </div>

            <div class="two-col" style="--delay: 0.12s">
              <div class="input-group">
                <label class="field-label">
                  <span class="label-dot dot-blue"></span>
                  {{ t('degreeProgram') }}
                </label>
                <div class="select-wrap">
                  <select v-model="form.degreeProgram" class="custom-select">
                    <option value="" disabled>{{ t('selectDegreeProgram') }}</option>
                    <option v-for="program in degreePrograms" :key="program.programCode" :value="program.programCode">
                      {{ program.programName }}
                    </option>
                  </select>
                  <svg class="select-arrow" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5">
                    <polyline points="6 9 12 15 18 9"></polyline>
                  </svg>
                </div>
              </div>

              <div class="input-group">
                <label class="field-label">
                  <span class="label-dot dot-indigo"></span>
                  {{ t('major') }}
                </label>
                <div class="select-wrap">
                  <select v-model="form.major" class="custom-select" :disabled="!form.degreeProgram">
                    <option value="" disabled>{{ t('selectMajor') }}</option>
                    <option v-for="major in availableMajors" :key="major.majorCode" :value="major.majorCode">
                      {{ major.majorName }}
                    </option>
                  </select>
                  <svg class="select-arrow" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5">
                    <polyline points="6 9 12 15 18 9"></polyline>
                  </svg>
                </div>
              </div>
            </div>

            <div class="input-group" style="--delay: 0.125s">
              <label class="field-label">
                <span class="label-dot dot-emerald"></span>
                {{ t('semester') }}
              </label>
              <div class="select-wrap">
                <select v-model="form.semester" class="custom-select">
                  <option value="" disabled>{{ t('selectSemester') }}</option>
                  <option value="1">{{ t('semester1') }}</option>
                  <option value="2">{{ t('semester2') }}</option>
                </select>
                <svg class="select-arrow" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5">
                  <polyline points="6 9 12 15 18 9"></polyline>
                </svg>
              </div>
            </div>

            <div class="project-type-section" style="--delay: 0.12s">
              <label class="field-label">
                <span class="label-dot dot-blue"></span>
                {{ t('projectType') }}
              </label>
              <div class="project-type-options">
                <button type="button" class="project-type-option" :class="{ selected: form.projectType === 'group' }" @click="setProjectType('group')">
                  <span class="project-type-icon">👥</span>
                  <span class="project-type-copy"><strong>{{ t('groupProject') }}</strong><small>{{ t('createTeamProject') }}</small></span>
                  <span class="project-type-check">{{ form.projectType === 'group' ? '✓' : '' }}</span>
                </button>
                <button type="button" class="project-type-option" :class="{ selected: form.projectType === 'individual' }" @click="setProjectType('individual')">
                  <span class="project-type-icon">👤</span>
                  <span class="project-type-copy"><strong>{{ t('individualProject') }}</strong><small>{{ t('workIndependently') }}</small></span>
                  <span class="project-type-check">{{ form.projectType === 'individual' ? '✓' : '' }}</span>
                </button>
              </div>
            </div>

            <div v-if="form.projectType === 'individual'" class="owner-card" style="--delay: 0.14s">
              <div class="section-header">
                <label class="field-label" style="margin-bottom:0">
                  <span class="label-dot dot-violet"></span>
                  {{ t('projectOwner') }}
                </label>
                <span class="member-count-badge">{{ t('autoFilled') }}</span>
              </div>
              <div class="owner-profile">
                <div class="owner-avatar">{{ getInitial(currentUser.name) }}</div>
                <div class="owner-details">
                  <strong>{{ currentUser.name }}</strong>
                  <span>{{ t('studentId') }}: {{ currentUser.studentId }}</span>
                  <span>{{ currentUser.email }}</span>
                </div>
                <span class="creator-label">{{ t('you') }}</span>
              </div>
              <p class="owner-hint">{{ t('ownerAutoAssigned') }}</p>
            </div>

            <div v-if="form.projectType === 'group'" class="members-section" style="--delay: 0.15s">
              <div class="section-header">
                <label class="field-label" style="margin-bottom: 0">
                  <span class="label-dot dot-violet"></span>
                  {{ t('teamMembers') }}
                </label>
                <span class="member-count-badge">{{ form.members.length }} / 5</span>
              </div>

              <div class="members-list">
                <transition-group name="member-anim">
                  <div v-for="(member, index) in form.members" :key="member._id" class="member-row">
                    <div class="member-index">{{ index + 1 }}</div>
                    <div class="member-fields">
                      <div class="input-wrap">
                        <input type="text" v-model="member.name" placeholder="Full name" :class="{ filled: member.name }" :disabled="index === 0" />
                        <div class="input-underline"></div>
                      </div>
                      <div class="input-wrap">
                        <input type="text" v-model="member.id" placeholder="Student ID" :class="{ filled: member.id }" :disabled="index === 0" />
                        <div class="input-underline"></div>
                      </div>
                      <div class="input-wrap">
                        <input type="email" v-model="member.email" placeholder="Email Address" :class="{ filled: member.email }" :disabled="index === 0" />
                        <div class="input-underline"></div>
                      </div>
                    </div>
                    <div class="member-actions">
                      <span v-if="index === 0" class="creator-label">{{ t('you') }}</span>
                      <button v-if="index !== 0 && form.members.length > 1" class="btn-remove" @click="removeMember(index)">
                        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round">
                          <line x1="18" y1="6" x2="6" y2="18"></line>
                          <line x1="6" y1="6" x2="18" y2="18"></line>
                        </svg>
                      </button>
                    </div>
                  </div>
                </transition-group>
              </div>

              <button v-if="form.members.length < 5" class="btn-add-member" @click="addMember">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round">
                  <line x1="12" y1="5" x2="12" y2="19"></line>
                  <line x1="5" y1="12" x2="19" y2="12"></line>
                </svg>
                {{ t('addTeamMember') }}
              </button>
            </div>

            <!-- ─── Advisor / Co-Advisor / Committee ─── -->
            <div class="two-col" style="--delay: 0.2s">
              <div class="input-group">
                <label class="field-label">
                  <span class="label-dot dot-emerald"></span>
                  {{ t('advisor') }}
                </label>
                <div class="advisor-select-row">
                  <div class="select-wrap" style="flex:1">
                    <select v-model="form.advisor" class="custom-select" :disabled="staffLoading">
                      <option value="" disabled>{{ staffLoading ? 'Loading advisors...' : t('selectAdvisor') }}</option>
                      <option v-for="teacher in advisors" :key="teacher._id" :value="teacher._id">{{ getTeacherName(teacher) }}</option>
                    </select>
                    <svg class="select-arrow" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5">
                      <polyline points="6 9 12 15 18 9"></polyline>
                    </svg>
                  </div>
                </div>

                <label class="field-label" style="margin-top: 16px">
                  <span class="label-dot dot-violet"></span>
                  {{ t('coAdvisor') }}
                  <span class="optional-badge">{{ t('optional') }}</span>
                </label>
                <div class="advisor-select-row">
                  <div class="select-wrap" style="flex:1">
                    <select v-model="form.coAdvisor" class="custom-select" :disabled="staffLoading">
                      <option value="">{{ t('noCoAdvisor') }}</option>
                      <option v-for="teacher in coAdvisorOptions" :key="teacher._id" :value="teacher._id">{{ getTeacherName(teacher) }}</option>
                    </select>
                    <svg class="select-arrow" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5">
                      <polyline points="6 9 12 15 18 9"></polyline>
                    </svg>
                  </div>
                </div>
                <p class="optional-hint">
                  This field is optional. Leave it as "{{ t('noCoAdvisor') }}" if your project does not have one.
                </p>
              </div>

              <div class="input-group">
                <label class="field-label">
                  <span class="label-dot dot-amber"></span>
                  {{ t('committee') }}
                </label>
                <div class="advisor-select-row" style="margin-bottom: 12px">
                  <div class="select-wrap" style="flex:1">
                    <select v-model="form.committee1" class="custom-select" :disabled="staffLoading">
                      <option value="" disabled>{{ staffLoading ? 'Loading committee...' : t('committee1') }}</option>
                      <option v-for="teacher in committee1Options" :key="teacher._id" :value="teacher._id">{{ getTeacherName(teacher) }}</option>
                    </select>
                    <svg class="select-arrow" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5">
                      <polyline points="6 9 12 15 18 9"></polyline>
                    </svg>
                  </div>
                </div>
                <div class="advisor-select-row">
                  <div class="select-wrap" style="flex:1">
                    <select v-model="form.committee2" class="custom-select" :disabled="staffLoading">
                      <option value="" disabled>{{ staffLoading ? 'Loading committee...' : t('committee2') }}</option>
                      <option v-for="teacher in committee2Options" :key="teacher._id" :value="teacher._id">{{ getTeacherName(teacher) }}</option>
                    </select>
                    <svg class="select-arrow" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5">
                      <polyline points="6 9 12 15 18 9"></polyline>
                    </svg>
                  </div>
                </div>
              </div>
              <p v-if="staffLoadError" class="optional-hint" role="alert">{{ staffLoadError }}</p>
              <p v-else-if="!staffLoading && advisors.length === 0" class="optional-hint">No active advisor accounts found. Check the users collection and API response.</p>
              <p v-else-if="!staffLoading && committeeMembers.length === 0" class="optional-hint">No active accounts with the Committee role were found. Please activate an account and assign the "committee" role in Admin → Users.</p>
            </div>
          </div>

          <div class="form-footer">
            <button class="btn-submit" @click="handleSubmit" :class="{ loading: isSubmitting }">
              <span v-if="!isSubmitting" class="btn-submit-inner">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round">
                  <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm5 11h-4v4h-2v-4H7v-2h4V7h2v4h4v2z"/>
                </svg>
                Create Project
              </span>
              <span v-else class="spinner"></span>
            </button>
            <button class="btn-cancel" @click="$router.back()">{{ t('cancel') }}</button>
          </div>
        </div>
      </template>

      <!-- ═══════════════════════════════════════════════ -->
      <!-- DETAIL VIEW (หลัง submit)                       -->
      <!-- ═══════════════════════════════════════════════ -->
      <template v-else>
        <!-- Header -->
        <div class="page-header" :class="{ visible: detailMounted }">
          <button class="btn-back" @click="submitted = false; detailMounted = false">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
              <path d="M19 12H5M12 5l-7 7 7 7"/>
            </svg>
            Back to Form
          </button>
          <div class="header-right">
            <div class="year-badge">{{ t('academicYear') }}: {{ project?.academicYear || form.academicYear }}</div>
            <div class="status-summary">
              <span class="dot dot-green"></span>{{ confirmedCount }} {{ t('confirmed') }}
              <span class="dot dot-yellow" style="margin-left:10px"></span>{{ pendingCount }} {{ t('awaiting') }}
              
            </div>
          </div>
        </div>

        <!-- Project Title Card -->
        <div class="project-title-card" :class="{ visible: detailMounted }">
          <div class="ptc-left">
            <div class="ptc-icon">
              <svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor">
                <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm5 11h-4v4h-2v-4H7v-2h4V7h2v4h4v2z"/>
              </svg>
            </div>
            <div>
              <template v-if="!editingTitle">
                <h1 class="ptc-title-en">{{ project.nameEn }}</h1>
                <p class="ptc-title-th">{{ project.nameTh }}</p>
              </template>
              <template v-else>
                <input class="edit-input edit-title-en" v-model="editDraft.nameEn" placeholder="Project name (EN)" />
                <input class="edit-input edit-title-th" v-model="editDraft.nameTh" placeholder="ชื่อโปรเจค (TH)" />
              </template>
            </div>
          </div>
          <div class="ptc-actions">
            <template v-if="!editingTitle">
              <button class="btn-edit" @click="requestEditTitle">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round">
                  <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/>
                  <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/>
                </svg>
                Edit
              </button>
            </template>
            <template v-else>
              <button class="btn-save" @click="saveTitle">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round">
                  <polyline points="20 6 9 17 4 12"></polyline>
                </svg>
                Save
              </button>
              <button class="btn-discard" @click="cancelEditTitle">{{ t('cancel') }}</button>
            </template>
          </div>
        </div>

        <!-- Main Grid -->
        <div class="main-grid" :class="{ visible: detailMounted }">

          <!-- LEFT: Team Members -->
          <div class="section-card">
            <div class="section-header-row">
              <h2 class="section-title">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor">
                  <path d="M16 11c1.66 0 2.99-1.34 2.99-3S17.66 5 16 5c-1.66 0-3 1.34-3 3s1.34 3 3 3zm-8 0c1.66 0 2.99-1.34 2.99-3S9.66 5 8 5C6.34 5 5 6.34 5 8s1.34 3 3 3zm0 2c-2.33 0-7 1.17-7 3.5V19h14v-2.5c0-2.33-4.67-3.5-7-3.5zm8 0c-.29 0-.62.02-.97.05 1.16.84 1.97 1.97 1.97 3.45V19h6v-2.5c0-2.33-4.67-3.5-7-3.5z"/>
                </svg>
                Team Members
              </h2>
              <button class="btn-edit-sm" @click="editingMembers = !editingMembers">
                <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round">
                  <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/>
                  <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/>
                </svg>
                {{ editingMembers ? 'Done' : 'Edit' }}
              </button>
            </div>
            <div class="member-list">
              <div
                v-for="(member, idx) in project.members"
                :key="member.id"
                class="member-card"
                :class="statusClass(member.status)"
                :style="{ '--delay': idx * 0.08 + 's' }"
              >
                <div class="member-avatar-wrap">
                  <div class="member-avatar" :style="{ background: avatarGradients[idx % avatarGradients.length] }">
                    {{ getInitial(member.name) }}
                  </div>
                  <span class="status-dot-abs" :class="'sdot-' + member.status"></span>
                </div>
                <div class="member-info" v-if="!editingMembers">
                  <div class="m-name">{{ member.name }} <span v-if="idx === 0" class="you-badge">{{ t('you') }}</span></div>
                  <div class="m-id">{{ emailDisplayName(member.email) || member.studentId }}</div>
                  <div class="m-email">{{ member.email }}</div>
                </div>
                <div class="member-info" v-else>
                  <input class="inline-edit" v-model="member.name" placeholder="Full name" />
                  <input class="inline-edit" v-model="member.studentId" placeholder="Student ID" />
                  <input class="inline-edit" v-model="member.email" placeholder="Email" />
                </div>
                <div class="member-status-col">
                  <span class="status-pill" :class="'pill-' + member.status">
                    <span class="pill-dot"></span>
                    {{ statusLabel(member.status) }}
                  </span>
                  <span class="status-time">{{ member.time }}</span>
                  <button v-if="idx !== 0" class="btn-send-detail" @click="sendEmail(member)" style="margin-top:8px">
                    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
                      <line x1="22" y1="2" x2="11" y2="13"></line>
                      <polygon points="22 2 15 22 11 13 2 9 22 2"></polygon>
                    </svg>
                    Send
                  </button>
                </div>
              </div>
            </div>
          </div>

          <!-- RIGHT: Advisor / Committee -->
          <div class="right-col">
            <div class="section-card" style="margin-bottom: 20px">
              <h2 class="section-title">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor">
                  <path d="M12 3L1 9l4 2.18v6L12 21l7-3.82v-6l2-1.09V17h2V9L12 3zm6.82 6L12 12.72 5.18 9 12 5.28 18.82 9zM17 15.99l-5 2.73-5-2.73v-3.72L12 15l5-2.73v3.72z"/>
                </svg>
                Advisor &amp; Co-Advisor
              </h2>
              <div class="role-list">
                <div
                  v-for="(adv, idx) in project.advisors"
                  :key="adv.id"
                  class="role-card"
                  :class="statusClass(adv.status)"
                  :style="{ '--delay': idx * 0.1 + 's' }"
                >
                  <div class="role-avatar-wrap">
                    <div class="role-avatar" :style="{ background: advisorColors[idx % advisorColors.length] }">
                      {{ getInitial(adv.name) }}
                    </div>
                    <span class="status-dot-abs" :class="'sdot-' + adv.status"></span>
                  </div>
                  <div class="role-info">
                    <div class="r-name">{{ adv.name }}</div>
                    <div class="r-role">{{ adv.role }}</div>
                    <div class="r-email">{{ adv.email }}</div>
                  </div>
                  <div class="role-status-col">
                    <span class="status-pill" :class="'pill-' + adv.status">
                      <span class="pill-dot"></span>
                      {{ statusLabel(adv.status) }}
                    </span>
                    <span class="status-time">{{ adv.time }}</span>
                    <button class="btn-send-detail" @click="sendRoleEmailDetail(adv)" style="margin-top:8px">
                      <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
                        <line x1="22" y1="2" x2="11" y2="13"></line>
                        <polygon points="22 2 15 22 11 13 2 9 22 2"></polygon>
                      </svg>
                      Send
                    </button>
                  </div>
                </div>
              </div>
            </div>

            <div class="section-card">
              <h2 class="section-title">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor">
                  <path d="M17 12h-5v5h5v-5zM16 1v2H8V1H6v2H5c-1.11 0-1.99.9-1.99 2L3 19c0 1.1.89 2 2 2h14c1.1 0 2-.9 2-2V5c0-1.1-.9-2-2-2h-1V1h-2zm3 18H5V8h14v11z"/>
                </svg>
                Committee
              </h2>
              <div class="role-list">
                <div
                  v-for="(com, idx) in project.committee"
                  :key="com.id"
                  class="role-card"
                  :class="statusClass(com.status)"
                  :style="{ '--delay': idx * 0.1 + 's' }"
                >
                  <div class="role-avatar-wrap">
                    <div class="role-avatar" style="background: linear-gradient(135deg,#e0e7ff,#c7d2fe)">
                      {{ getInitial(com.name) }}
                    </div>
                    <span class="status-dot-abs" :class="'sdot-' + com.status"></span>
                  </div>
                  <div class="role-info">
                    <div class="r-name">{{ com.name }}</div>
                    <div class="r-role">{{ com.role }}</div>
                    <div class="r-email">{{ com.email }}</div>
                  </div>
                  <div class="role-status-col">
                    <span class="status-pill" :class="'pill-' + com.status">
                      <span class="pill-dot"></span>
                      {{ statusLabel(com.status) }}
                    </span>
                    <span class="status-time">{{ com.time }}</span>
                    <button class="btn-send-detail" @click="sendRoleEmailDetail(com)" style="margin-top:8px">
                      <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
                        <line x1="22" y1="2" x2="11" y2="13"></line>
                        <polygon points="22 2 15 22 11 13 2 9 22 2"></polygon>
                      </svg>
                      Send
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        <!-- Overall Progress Bar -->
        <div class="overall-bar" :class="{ visible: detailMounted }">
          <div class="overall-label">{{ t('overallConfirmationProgress') }}</div>
          <div class="progress-track">
            <div class="progress-fill-green" :style="{ width: confirmedPct + '%' }"></div>
            <div class="progress-fill-yellow" :style="{ width: pendingPct + '%', left: confirmedPct + '%' }"></div>
            <div class="progress-fill-red" :style="{ width: declinedPct + '%', left: (confirmedPct + pendingPct) + '%' }"></div>
          </div>
          <div class="overall-stats">
            <span class="ostat green">{{ confirmedCount }}/{{ totalCount }} {{ t('confirmed') }}</span>
            <span class="ostat yellow">{{ pendingCount }} {{ t('awaiting') }}</span>
            
          </div>
        </div>
      </template>

    </div>

    <!-- ─── Confirm Modal ─── -->
    <Teleport to="body">
      <Transition name="modal-fade">
        <div v-if="showConfirmModal" class="modal-backdrop" @click.self="showConfirmModal = false">
          <div class="modal-box">
            <div class="modal-icon">
              <svg width="28" height="28" viewBox="0 0 24 24" fill="currentColor">
                <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm5 11h-4v4h-2v-4H7v-2h4V7h2v4h4v2z"/>
              </svg>
            </div>
            <h2 class="modal-title">{{ t('confirmProjectCreation') }}</h2>
            <p class="modal-desc">{{ t('confirmCreateProject') }}</p>
            <div class="modal-divider"></div>
            <div class="invitation-notice">
              <div class="invitation-notice-header">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none"
                  stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"
                  aria-hidden="true">
                  <path d="M4 4h16v16H4z"/>
                  <path d="m4 7 8 6 8-6"/>
                  <path d="m9 16 2 2 4-4"/>
                </svg>
                <span class="invitation-notice-title">{{ t('invitationEmails') }}</span>
              </div>
              <p class="invitation-notice-desc">
                {{ form.projectType === 'group' ? (form.coAdvisor ? 'Invitation emails will be sent to all team members, the advisor, co-advisor, and committee members.' : 'Invitation emails will be sent to all team members, the advisor, and committee members.') : (form.coAdvisor ? 'Invitation emails will be sent to the advisor, co-advisor, and committee members.' : 'Invitation emails will be sent to the advisor and committee members.') }}
              </p>
              <div class="invitation-notice-foot">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none"
                  stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"
                  aria-hidden="true">
                  <circle cx="12" cy="12" r="10"/>
                  <path d="M12 11v5M12 7h.01"/>
                </svg>
                <span>{{ t('invitationNotice') }}</span>
              </div>
            </div>
            <div class="modal-actions">
              <button class="modal-btn-cancel" @click="showConfirmModal = false">{{ t('cancel') }}</button>
              <button class="modal-btn-confirm" @click="confirmCreate" :class="{ loading: isSubmitting }">
                <span v-if="!isSubmitting">{{ t('confirmAndCreate') }}</span>
                <span v-else class="spinner"></span>
              </button>
            </div>
          </div>
        </div>
      </Transition>
    </Teleport>

  </div>
</template>

<script setup>
import { ref, computed, onMounted, watch, reactive } from 'vue'
import { useRouter } from 'vue-router'
import { studentAPI, projectAPI, invitationAPI, degreeProgramAPI } from '@/services/api'
import { authService } from '@/services/authService'
import { t } from '@/plugins/i18n'

// ── State ─────────────────────────────────────────────
const router = useRouter()
const mounted = ref(false)
const submitted = ref(false)
const detailMounted = ref(false)
const isSubmitting = ref(false)
const showConfirmModal = ref(false)
const editingTitle = ref(false)
const editingMembers = ref(false)
const editDraft = ref({ nameEn: '', nameTh: '' })
let memberIdCounter = 10

// Resolve identifiers before initializing currentUser.
// Student ID is the email prefix (e.g. 6631501027 from 6631501027@lamduan.mfu.ac.th).
// This takes precedence over legacy TEST-* values stored on test accounts.
function emailDisplayName(email) {
  return typeof email === 'string' ? email.trim().split('@')[0] : ''
}

function getStudentIdentifier(email, fallback = '') {
  return emailDisplayName(email) || String(fallback || '').trim()
}

// Use the currently authenticated account. This works with Development Login
// now and can continue to work when MFU SSO is integrated later.
const storedUser = authService.getUser() || {}
const currentUser = reactive({
  name: [storedUser.firstName, storedUser.lastName].filter(Boolean).join(' ') || storedUser.name || storedUser.studentId || '',
  studentId: getStudentIdentifier(storedUser.email, storedUser.studentId),
  email: storedUser.email || '',
  _id: storedUser._id || storedUser.id || '',
})

// ── Form Data ─────────────────────────────────────────
// Advisor and committee selections store MongoDB User _id values.
const form = ref({
  nameEn: '',
  nameTh: '',
  description: '',
  academicYear: new Date().getFullYear(),
  degreeProgram: '',
  major: '',
  semester: '',
  projectType: 'group',
  members: [
    { _id: 1, name: currentUser.name, id: currentUser.studentId, email: currentUser.email },
  ],
  advisor: '',
  coAdvisor: '',
  committee1: '',
  committee2: '',
})

// Keep project-name fields in their intended writing systems.
// English field: remove Thai characters. Thai field: remove Latin characters.
// Numbers, spaces, and common punctuation are retained in both fields.
function filterProjectNameInput(event, field) {
  const rawValue = event?.target?.value ?? ''
  const filteredValue = field === 'nameEn'
    ? rawValue.replace(/[\u0E00-\u0E7F]/g, '')
    : rawValue.replace(/\p{Script=Latin}/gu, '')

  if (event?.target) event.target.value = filteredValue
  form.value[field] = filteredValue
}

const degreePrograms = ref([])
const programLoadError = ref('')

const availableMajors = computed(() =>
  degreePrograms.value.find((program) => program.programCode === form.value.degreeProgram)?.majors || []
)

const loadDegreePrograms = async () => {
  try {
    const response = await degreeProgramAPI.getAll()
    degreePrograms.value = response.programs || []
    if (!degreePrograms.value.some((program) => program.programCode === form.value.degreeProgram)) {
      form.value.degreeProgram = ''
      form.value.major = ''
    }
  } catch (error) {
    programLoadError.value = error.message || 'Unable to load degree programs.'
  }
}

watch(() => form.value.degreeProgram, () => {
  form.value.major = ''
})

const students = ref([])
const advisors = ref([])
const committeeMembers = ref([])
const staffLoading = ref(false)
const staffLoadError = ref('')
const loadError = ref('')

// API responses may be raw arrays, Axios responses, or { success, data } wrappers.
const unwrapList = (response) => {
  // Axios response may wrap Express response: response.data.data.
  // Some list endpoints use { users: [] }, { students: [] } or { staff: [] }.
  const queue = [response]
  const seen = new Set()

  while (queue.length) {
    const value = queue.shift()
    if (!value || typeof value !== 'object' || seen.has(value)) continue
    seen.add(value)

    if (Array.isArray(value)) return value

    for (const key of ['data', 'users', 'students', 'staff', 'results', 'items']) {
      if (value[key] !== undefined && value[key] !== null) queue.push(value[key])
    }
  }

  return []
}

const idOf = (value) => {
  if (!value) return ''
  const raw = typeof value === 'object' ? (value._id || value.id || value.userId) : value
  return raw == null ? '' : String(raw)
}

const normalizeRole = (value) => String(value || '').trim().toLowerCase()

const getStudentName = (student) =>
  [student?.firstName, student?.lastName].filter(Boolean).join(' ') ||
  student?.name ||
  student?.studentId ||
  'Unknown student'

// Display staff by the email prefix (e.g. rose@gmail.com -> rose),
// not by seeded/demo display names such as "Test Advisor".
const getTeacherName = (teacher) =>
  emailDisplayName(teacher?.email) ||
  [teacher?.firstName, teacher?.lastName].filter(Boolean).join(' ') ||
  teacher?.name ||
  'Unnamed teacher'

const coAdvisorOptions = computed(() =>
  advisors.value.filter((teacher) => teacher._id !== form.value.advisor)
)

const committee1Options = computed(() =>
  committeeMembers.value.filter((teacher) => teacher._id !== form.value.committee2)
)

const committee2Options = computed(() =>
  committeeMembers.value.filter((teacher) => teacher._id !== form.value.committee1)
)

// Keep advisor/co-advisor and the two committee selections distinct.
watch(() => form.value.advisor, (value) => {
  if (value && value === form.value.coAdvisor) form.value.coAdvisor = ''
})
watch(() => form.value.committee1, (value) => {
  if (value && value === form.value.committee2) form.value.committee2 = ''
})
watch(() => form.value.committee2, (value) => {
  if (value && value === form.value.committee1) form.value.committee1 = ''
})

const loadProjectStaff = async () => {
  staffLoading.value = true
  staffLoadError.value = ''
  try {
    const response = await studentAPI.getProjectStaff()
    const staff = unwrapList(response)
      .filter((person) => person && idOf(person))
      .map((person) => {
        // รองรับบัญชีที่มีหลาย Role: roles[] เป็นแหล่งข้อมูลหลัก
        // และ fallback ไป role สำหรับบัญชีเก่าที่ยังไม่มี roles
        const roles = Array.isArray(person.roles) && person.roles.length
          ? person.roles.map(normalizeRole).filter(Boolean)
          : [normalizeRole(person.role)].filter(Boolean)

        return {
          ...person,
          _id: idOf(person),
          role: normalizeRole(person.role),
          roles: [...new Set(roles)],
        }
      })
      .filter((person) => person.isActive !== false)

    // บัญชีเดียวสามารถอยู่ได้ทั้งสองรายการ เช่น Advisor + Committee
    advisors.value = staff.filter((person) => person.roles.includes('advisor'))
    committeeMembers.value = staff.filter((person) => person.roles.includes('committee'))

    // Clear selected IDs that are no longer active / available in MongoDB.
    if (!advisors.value.some((person) => person._id === form.value.advisor)) form.value.advisor = ''
    if (!advisors.value.some((person) => person._id === form.value.coAdvisor)) form.value.coAdvisor = ''
    if (!committeeMembers.value.some((person) => person._id === form.value.committee1)) form.value.committee1 = ''
    if (!committeeMembers.value.some((person) => person._id === form.value.committee2)) form.value.committee2 = ''
  } catch (error) {
    staffLoadError.value = `Unable to load advisor/committee list: ${error.message}`
  } finally {
    staffLoading.value = false
  }
}

const loadStudents = async () => {
  try {
    const response = await studentAPI.getAll()
    students.value = unwrapList(response)
      .filter((student) => student && normalizeRole(student.role || 'student') === 'student')
      .map((student) => ({ ...student, _id: idOf(student) }))

    const currentEmail = String(currentUser.email || '').trim().toLowerCase()
    const account = students.value.find((student) =>
      (currentUser._id && student._id.toLowerCase() === String(currentUser._id).toLowerCase()) ||
      (currentEmail && String(student.email || '').trim().toLowerCase() === currentEmail) ||
      (currentUser.studentId && String(student.studentId || '').trim().toLowerCase() === String(currentUser.studentId).trim().toLowerCase())
    )

    if (!account) {
      loadError.value = 'ไม่พบบัญชีที่กำลัง Login อยู่ในฐานข้อมูล กรุณา Logout แล้ว Login ใหม่'
      return
    }

    Object.assign(currentUser, {
      _id: account._id,
      studentId: getStudentIdentifier(account.email || currentUser.email, account.studentId),
      name: getStudentName(account),
      email: account.email || '',
    })

    if (form.value.members[0]) {
      Object.assign(form.value.members[0], {
        name: currentUser.name,
        id: currentUser.studentId,
        email: currentUser.email,
      })
    }
  } catch (error) {
    loadError.value = `${t('loadStudentsError')}: ${error.message}`
  }
}

watch(submitted, (value) => {
  if (value) {
    detailMounted.value = false
    setTimeout(() => { detailMounted.value = true }, 80)
  }
})

onMounted(() => {
  setTimeout(() => { mounted.value = true }, 80)
  loadStudents()
  loadProjectStaff()
  loadDegreePrograms()
})

const project = ref(null)

const buildProject = (savedProject = null) => {
  const filledMembers = (form.value.projectType === 'individual'
    ? form.value.members.slice(0, 1)
    : form.value.members)
    .filter((member) => member.name)
    .map((member, index) => ({
      id: member._id,
      name: member.name,
      studentId: member.id,
      email: member.email || '',
      status: index === 0 ? 'confirmed' : 'pending',
      time: index === 0 ? `${t('confirmed')} · just now` : 'Invitation created',
    }))

  const selectedAdvisor = advisors.value.find((person) => person._id === form.value.advisor)
  const selectedCoAdvisor = advisors.value.find((person) => person._id === form.value.coAdvisor)
  const selectedCommittee1 = committeeMembers.value.find((person) => person._id === form.value.committee1)
  const selectedCommittee2 = committeeMembers.value.find((person) => person._id === form.value.committee2)

  const projectAdvisors = []
  if (selectedAdvisor) projectAdvisors.push({
    id: selectedAdvisor._id, name: getTeacherName(selectedAdvisor), role: 'Main Advisor',
    email: selectedAdvisor.email || '', status: 'pending', time: 'Invitation sent',
  })
  if (selectedCoAdvisor) projectAdvisors.push({
    id: selectedCoAdvisor._id, name: getTeacherName(selectedCoAdvisor), role: 'Co-Advisor',
    email: selectedCoAdvisor.email || '', status: 'pending', time: 'Invitation sent',
  })

  const committee = []
  if (selectedCommittee1) committee.push({
    id: selectedCommittee1._id, name: getTeacherName(selectedCommittee1), role: t('committee1'),
    email: selectedCommittee1.email || '', status: 'pending', time: 'Invitation sent',
  })
  if (selectedCommittee2) committee.push({
    id: selectedCommittee2._id, name: getTeacherName(selectedCommittee2), role: t('committee2'),
    email: selectedCommittee2.email || '', status: 'pending', time: 'Invitation sent',
  })

  project.value = {
    _id: savedProject?._id,
    nameEn: form.value.nameEn,
    nameTh: form.value.nameTh,
    description: form.value.description,
    academicYear: form.value.academicYear,
    degreeProgram: form.value.degreeProgram,
    major: form.value.major,
    semester: form.value.semester,
    projectType: form.value.projectType,
    members: filledMembers,
    advisors: projectAdvisors,
    committee,
  }
}

// ── Computed (detail view) ────────────────────────────
const avatarGradients = [
  'linear-gradient(135deg,#c7d2fe,#818cf8)',
  'linear-gradient(135deg,#bfdbfe,#60a5fa)',
  'linear-gradient(135deg,#d9f99d,#86efac)',
  'linear-gradient(135deg,#fde68a,#fbbf24)',
  'linear-gradient(135deg,#fecdd3,#f87171)',
]
const advisorColors = [
  'linear-gradient(135deg,#fde68a,#fbbf24)',
  'linear-gradient(135deg,#bbf7d0,#34d399)',
]

const allPeople = computed(() => project.value
  ? [...project.value.members, ...project.value.advisors, ...project.value.committee]
  : []
)
const totalCount = computed(() => allPeople.value.length)
const confirmedCount = computed(() => allPeople.value.filter((person) => person.status === 'confirmed').length)
const pendingCount = computed(() => allPeople.value.filter((person) => person.status === 'pending').length)
const declinedCount = computed(() => allPeople.value.filter((person) => person.status === 'declined').length)
const confirmedPct = computed(() => totalCount.value ? (confirmedCount.value / totalCount.value) * 100 : 0)
const pendingPct = computed(() => totalCount.value ? (pendingCount.value / totalCount.value) * 100 : 0)
const declinedPct = computed(() => totalCount.value ? (declinedCount.value / totalCount.value) * 100 : 0)

// ── Helpers ──────────────────────────────────────────
const getInitial = (name) => name ? name.charAt(0).toUpperCase() : '?'
const statusLabel = (status) => ({ confirmed: t('confirmed'), pending: t('awaiting'), declined: t('declined') }[status] || status)
const statusClass = (status) => ({ confirmed: 'card-confirmed', pending: 'card-pending', declined: 'card-declined' }[status] || '')

const setProjectType = (type) => {
  form.value.projectType = type
  if (type === 'individual') {
    form.value.members = form.value.members.slice(0, 1)
  } else if (form.value.members.length === 1) {
    addMember()
  }
}

const addMember = () => {
  if (form.value.members.length < 5) {
    form.value.members.push({ _id: ++memberIdCounter, name: '', id: '', email: '' })
  }
}
const removeMember = (index) => {
  if (index !== 0) form.value.members.splice(index, 1)
}

// This UI action is informational only; invitation emails are not configured yet.
const sendEmail = (member) => {
  if (!member.email) return alert(t('enterEmailBeforeSending'))
  alert(t('invitationStoredNotice'))
}
const sendRoleEmail = (role, person) => {
  if (!person) return alert(t('selectPersonFirst').replace('{role}', role))
  alert(t('invitationStoredNotice'))
}

const handleSubmit = () => {
  showConfirmModal.value = true
}

// Normalize common API response shapes without mistaking the Axios wrapper
// { data: { success: true, data: null } } for an existing project.
const unwrapObject = (response) => {
  const body = response?.data ?? response
  return body?.data?.project || body?.data || body?.project || body
}

const confirmCreate = async () => {
  // Backend remains the source of truth; this check only improves the UX.
  try {
    const existingResponse = await projectAPI.getMine()
    const existingProject = unwrapObject(existingResponse)
    if (existingProject && existingProject._id) {
      alert(t('activeProjectExists'))
      return
    }
  } catch (checkError) {
    alert(checkError.message || 'Unable to verify your project status.')
    return
  }

  if (!currentUser._id) {
    alert(loadError.value || 'ยังโหลดบัญชีที่ Login อยู่ไม่สำเร็จ กรุณาตรวจสอบ Backend และลองใหม่')
    return
  }
  if (!form.value.nameEn.trim() || !form.value.nameTh.trim()) {
    alert(t('enterBothProjectNames'))
    return
  }
  if (!form.value.description.trim()) {
    alert(t('enterProjectDescription'))
    return
  }
  if (!Number.isInteger(Number(form.value.academicYear)) || Number(form.value.academicYear) < 2000) {
    alert(`Please enter a valid academic year (${t('enterAcademicYear')}).`)
    return
  }
  if (!form.value.degreeProgram || !form.value.major) {
    alert(t('selectProgramAndMajor'))
    return
  }
  if (!['1', '2'].includes(String(form.value.semester))) {
    alert(t('selectSemesterError'))
    return
  }
  if (form.value.projectType === 'group' && form.value.members.length < 2) {
    alert(t('addTeamMemberOrIndividual'))
    return
  }

  isSubmitting.value = true
  try {
    const memberRows = form.value.projectType === 'group'
      ? form.value.members.slice(1).filter((member) => member.id.trim())
      : []

    if (form.value.projectType === 'group' && memberRows.length !== form.value.members.length - 1) {
      throw new Error('กรุณากรอก Student ID ของสมาชิกทุกคน')
    }

    const memberIds = memberRows.map((member) => {
      const enteredStudentId = String(member.id || '').trim()
      const matched = students.value.find((student) =>
        String(student.studentId || '').trim().toLowerCase() === enteredStudentId.toLowerCase()
      )

      if (!matched) {
        throw new Error(
          `ไม่พบ Student ID: ${enteredStudentId} ในรายชื่อนักศึกษา (ช่องสมาชิกใช้ Student ID ของนักศึกษาเท่านั้น ไม่ใช่อีเมลหรือรหัสอาจารย์)`
        )
      }

      if (normalizeRole(matched.role || 'student') !== 'student') {
        throw new Error(`${enteredStudentId} ไม่ใช่บัญชีนักศึกษา กรุณาเลือกอาจารย์จากช่อง Advisor / Committee แยกต่างหาก`)
      }

      member.name = getStudentName(matched)
      member.email = matched.email || ''
      return matched._id
    })

    // Ensure selected staff IDs are actual accounts returned by the staff endpoint.
    if (form.value.advisor && !advisors.value.some((person) => person._id === idOf(form.value.advisor))) {
      throw new Error('บัญชี Advisor ที่เลือกไม่อยู่ในรายชื่ออาจารย์ที่ใช้งานได้ กรุณาเลือกใหม่')
    }
    if (form.value.coAdvisor && !advisors.value.some((person) => person._id === idOf(form.value.coAdvisor))) {
      throw new Error('บัญชี Co-Advisor ที่เลือกไม่อยู่ในรายชื่ออาจารย์ที่ใช้งานได้ กรุณาเลือกใหม่')
    }

    const selectedCommitteeIds = [form.value.committee1, form.value.committee2]
      .filter(Boolean)
      .map(idOf)

    if (selectedCommitteeIds.some((id) => !committeeMembers.value.some((person) => person._id === id))) {
      throw new Error('บัญชี Committee ที่เลือกไม่อยู่ในรายชื่อกรรมการที่ใช้งานได้ กรุณาเลือกใหม่')
    }

    const payload = {
      projectType: form.value.projectType,
      projectNameTH: form.value.nameTh.trim(),
      projectNameEN: form.value.nameEn.trim(),
      description: form.value.description.trim(),
      academicYear: Number(form.value.academicYear),
      degreeProgram: form.value.degreeProgram,
      major: form.value.major,
      semester: Number(form.value.semester),
      leaderId: currentUser._id,
      memberIds,
      // Store real MongoDB User ObjectIds selected from the active staff list.
      advisorId: form.value.advisor ? idOf(form.value.advisor) : null,
      coAdvisorId: form.value.coAdvisor ? idOf(form.value.coAdvisor) : null,
      committeeIds: selectedCommitteeIds,
    }

    const createResponse = await projectAPI.create(payload)
    const savedProject = unwrapObject(createResponse)
    const projectId = idOf(
      savedProject?._id ||
      savedProject?.project?._id ||
      createResponse?.data?.data?._id ||
      createResponse?.data?._id
    )

    const expectedStaffInvitationCount = [
      payload.advisorId,
      payload.coAdvisorId,
      ...payload.committeeIds,
    ].filter(Boolean).length
    const staffInvitations = createResponse?.data?.staffInvitations ||
      createResponse?.staffInvitations ||
      createResponse?.data?.data?.staffInvitations ||
      []

    if (expectedStaffInvitationCount > 0 && staffInvitations.length !== expectedStaffInvitationCount) {
      console.warn('Backend staff invitation count differs from selected staff.', {
        expected: expectedStaffInvitationCount,
        received: staffInvitations.length,
        response: createResponse,
      })
    }

    if (!projectId) {
      throw new Error('สร้างโครงงานแล้ว แต่ Backend ไม่ได้ส่ง project ID กลับมา')
    }

    const invitationResults = await Promise.allSettled(
      memberIds.map((invitedUserId) => invitationAPI.create({
        projectId,
        invitedById: currentUser._id,
        invitedUserId,
      }))
    )

    buildProject(savedProject)
    project.value.members = project.value.members.map((member, index) => ({
      ...member,
      status: index === 0 ? 'confirmed' : 'pending',
    }))

    const failedInvitations = invitationResults.filter((result) => result.status === 'rejected')
    if (failedInvitations.length) {
      alert(`สร้างโครงงานสำเร็จ แต่ส่งคำเชิญไม่ครบ ${failedInvitations.length} คน กรุณาตรวจสอบรายชื่อสมาชิก`)
    }

    showConfirmModal.value = false
    // After creation, open the canonical Project Details page so confirmation
    // and ongoing project management remain in one persistent location.
    await router.replace({ name: 'student-project', params: { id: projectId } })
  } catch (error) {
    console.error('Create project error:', error)
    alert(error.message || t('createProjectError'))
  } finally {
    isSubmitting.value = false
  }
}

// ── Title Edit (detail view) ──────────────────────────
const startEditTitle = () => {
  editDraft.value = { nameEn: project.value.nameEn, nameTh: project.value.nameTh }
  editingTitle.value = true
}
const saveTitle = () => {
  project.value.nameEn = editDraft.value.nameEn
  project.value.nameTh = editDraft.value.nameTh
  editingTitle.value = false
}
const cancelEditTitle = () => { editingTitle.value = false }

// Template event handlers
const requestEditTitle = () => startEditTitle()
const sendRoleEmailDetail = (person) => sendRoleEmail(person?.role || 'member', person)
</script>

<style scoped>
@import url('https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700;800&display=swap');

/* ─── Base ─────────────────────────────────────────── */
.dashboard-wrapper {
  position: relative; min-height: 100vh; background: #f4f5ff;
  font-family: 'Plus Jakarta Sans', sans-serif;
  padding: 40px 24px 80px; overflow: hidden;
}
.bg-mesh { position: fixed; inset: 0; z-index: 0; pointer-events: none; }
.blob { position: absolute; border-radius: 50%; filter: blur(90px); animation: blobDrift 14s ease-in-out infinite alternate; }
.blob-1 { width: 560px; height: 560px; background: #c7d2fe; top: -160px; right: -100px; opacity: 0.5; }
.blob-2 { width: 420px; height: 420px; background: #fecdd3; bottom: -80px; left: -80px; opacity: 0.4; animation-delay: 4s; }
.blob-3 { width: 320px; height: 320px; background: #a7f3d0; top: 35%; left: 5%; opacity: 0.35; animation-delay: 8s; }
.blob-4 { width: 280px; height: 280px; background: #fde68a; bottom: 20%; right: 5%; opacity: 0.3; animation-delay: 2s; }
@keyframes blobDrift {
  0%   { transform: translate(0,0) scale(1); }
  30%  { transform: translate(25px,-30px) scale(1.05); }
  65%  { transform: translate(-20px,18px) scale(0.96); }
  100% { transform: translate(12px,-12px) scale(1.03); }
}
.container-content { position: relative; z-index: 1; max-width: 1040px; margin: 0 auto; }

/* ─── Back Button ──────────────────────────────────── */
.btn-back {
  display: inline-flex; align-items: center; gap: 8px;
  background: rgba(255,255,255,0.8); backdrop-filter: blur(12px);
  border: 1px solid rgba(255,255,255,0.9); color: #4f46e5;
  font-weight: 700; font-size: 0.88rem; padding: 9px 18px;
  border-radius: 50px; cursor: pointer;
  box-shadow: 0 2px 12px rgba(79,70,229,0.1);
  font-family: 'Plus Jakarta Sans', sans-serif;
  transition: all 0.2s; margin-bottom: 28px;
  opacity: 0; transform: translateX(-12px);
}
.btn-back.visible { opacity: 1; transform: translateX(0); }
.btn-back:hover { background: white; transform: translateX(-3px); box-shadow: 0 4px 20px rgba(79,70,229,0.18); }

/* ─── Form Card ────────────────────────────────────── */
.form-card {
  background: rgba(255,255,255,0.82); backdrop-filter: blur(24px);
  border: 1px solid rgba(255,255,255,0.95); border-radius: 28px; padding: 48px 52px;
  box-shadow: 0 8px 24px rgba(79,70,229,0.06), 0 32px 64px rgba(0,0,0,0.04);
  opacity: 0; transform: translateY(28px);
  transition: opacity 0.65s ease 0.15s, transform 0.65s ease 0.15s;
  max-width: 860px; margin: 0 auto;
}
.form-card.visible { opacity: 1; transform: translateY(0); }

.form-header { display: flex; align-items: center; gap: 18px; margin-bottom: 28px; }
.form-header-icon {
  width: 56px; height: 56px; background: linear-gradient(135deg, #eef2ff, #ddd6fe);
  border-radius: 16px; display: flex; align-items: center; justify-content: center;
  color: #4f46e5; flex-shrink: 0; box-shadow: 0 4px 12px rgba(79,70,229,0.15);
}
.form-title { font-size: 1.7rem; font-weight: 800; color: #0f172a; letter-spacing: -0.4px; margin: 0 0 4px; }
.form-subtitle { font-size: 0.875rem; color: #94a3b8; font-weight: 500; margin: 0; }
.divider { height: 1px; background: linear-gradient(to right, #e0e7ff, transparent); margin-bottom: 36px; }
.form-body { display: flex; flex-direction: column; gap: 28px; }

.input-group { opacity: 0; transform: translateY(10px); animation: slideUp 0.5s ease forwards; animation-delay: var(--delay, 0s); }
@keyframes slideUp { to { opacity: 1; transform: translateY(0); } }

.optional-badge {
  display: inline-flex;
  align-items: center;
  padding: 3px 8px;
  border-radius: 999px;
  background: #eef2ff;
  color: #6366f1;
  font-size: 0.62rem;
  font-weight: 800;
  letter-spacing: 0.5px;
}

.optional-hint {
  margin: 7px 0 0;
  color: #94a3b8;
  font-size: 0.72rem;
  line-height: 1.5;
}

.field-label { display: flex; align-items: center; gap: 8px; font-size: 0.82rem; font-weight: 700; color: #475569; text-transform: uppercase; letter-spacing: 0.6px; margin-bottom: 10px; }
.label-dot { width: 6px; height: 6px; border-radius: 50%; flex-shrink: 0; }
.dot-blue    { background: #60a5fa; }
.dot-indigo  { background: #818cf8; }
.dot-violet  { background: #a78bfa; }
.dot-emerald { background: #34d399; }
.dot-amber   { background: #fbbf24; }
.lang-badge { font-size: 0.68rem; font-weight: 800; padding: 2px 7px; border-radius: 6px; background: #e0e7ff; color: #4f46e5; letter-spacing: 0.5px; }
.lang-th { background: #fce7f3; color: #db2777; }

.input-wrap { position: relative; }
input {
  width: 100%; padding: 13px 18px; border-radius: 14px; border: 1.5px solid #e8ecf4;
  background: rgba(248,250,252,0.8); font-size: 0.95rem;
  font-family: 'Plus Jakarta Sans', sans-serif; font-weight: 500; color: #0f172a;
  transition: border-color 0.2s, box-shadow 0.2s, background 0.2s; box-sizing: border-box;
}
input::placeholder { color: #b8c4d0; font-weight: 400; }
input:focus { border-color: #a5b4fc; background: white; box-shadow: 0 0 0 4px rgba(99,102,241,0.1); outline: none; }
input.filled { border-color: #c7d2fe; background: white; }
input:disabled { background: #f8fafc; color: #94a3b8; border-color: #e2e8f0; cursor: not-allowed; }
.description-input {
  width: 100%; min-height: 112px; resize: vertical; padding: 13px 18px;
  border-radius: 14px; border: 1.5px solid #e8ecf4;
  background: rgba(248,250,252,0.8); font-size: 0.95rem;
  font-family: 'Plus Jakarta Sans', sans-serif; font-weight: 500;
  color: #0f172a; line-height: 1.6; box-sizing: border-box;
  transition: border-color 0.2s, box-shadow 0.2s, background 0.2s;
}
.description-input:focus { border-color: #a5b4fc; background: white; box-shadow: 0 0 0 4px rgba(99,102,241,0.1); outline: none; }
.description-input::placeholder { color: #b8c4d0; font-weight: 400; }

.input-underline { position: absolute; bottom: 0; left: 50%; width: 0; height: 2px; background: linear-gradient(90deg, #4f46e5, #818cf8); border-radius: 2px; transition: width 0.3s ease, left 0.3s ease; }
input:focus ~ .input-underline { width: 100%; left: 0; }

.members-section { opacity: 0; transform: translateY(10px); animation: slideUp 0.5s ease forwards; animation-delay: var(--delay, 0s); }
.section-header { display: flex; align-items: center; justify-content: space-between; margin-bottom: 14px; }
.member-count-badge { font-size: 0.78rem; font-weight: 700; color: #4f46e5; background: #eef2ff; padding: 3px 12px; border-radius: 50px; }
.members-list { display: flex; flex-direction: column; gap: 10px; margin-bottom: 12px; }
.member-row { display: flex; align-items: center; gap: 12px; background: rgba(248,250,252,0.7); border: 1px solid #eef0f8; border-radius: 16px; padding: 14px 16px; transition: background 0.2s, box-shadow 0.2s; }
.member-row:hover { background: white; box-shadow: 0 2px 12px rgba(79,70,229,0.07); }
.member-index { width: 26px; height: 26px; border-radius: 8px; background: linear-gradient(135deg, #4f46e5, #818cf8); color: white; display: flex; align-items: center; justify-content: center; font-size: 0.72rem; font-weight: 800; flex-shrink: 0; }
.member-fields { display: grid; grid-template-columns: 2fr 1fr 2fr; gap: 10px; flex: 1; }
.member-fields input { padding: 10px 14px; font-size: 0.88rem; border-radius: 10px; border-color: #edf0f8; }
.member-actions { display: flex; gap: 8px; flex-shrink: 0; align-items: center; }
.creator-label { font-size: 0.75rem; font-weight: 700; color: #a5b4fc; background: #eef2ff; padding: 6px 12px; border-radius: 8px; white-space: nowrap; }
.btn-send { display: flex; align-items: center; gap: 6px; background: linear-gradient(135deg, #4f46e5, #6366f1); color: white; border: none; padding: 9px 14px; border-radius: 10px; font-size: 0.8rem; font-weight: 700; cursor: pointer; font-family: 'Plus Jakarta Sans', sans-serif; box-shadow: 0 3px 10px rgba(79,70,229,0.25); transition: all 0.2s ease; white-space: nowrap; }
.btn-send:hover { background: linear-gradient(135deg, #4338ca, #4f46e5); transform: translateY(-1px); }
.btn-remove { width: 34px; height: 34px; background: #fff0f0; border: 1px solid #fecaca; color: #f87171; border-radius: 10px; display: flex; align-items: center; justify-content: center; cursor: pointer; transition: all 0.2s; flex-shrink: 0; }
.btn-remove:hover { background: #fee2e2; transform: scale(1.08); }
.btn-add-member { display: inline-flex; align-items: center; gap: 8px; background: none; border: 1.5px dashed #a5b4fc; color: #4f46e5; font-weight: 700; font-size: 0.88rem; padding: 10px 18px; border-radius: 12px; cursor: pointer; transition: all 0.2s ease; font-family: 'Plus Jakarta Sans', sans-serif; }
.btn-add-member:hover { background: #eef2ff; border-color: #6366f1; }
.member-anim-enter-active { animation: memberIn 0.35s cubic-bezier(0.34,1.56,0.64,1); }
.member-anim-leave-active { animation: memberOut 0.25s ease forwards; }
@keyframes memberIn  { from { opacity: 0; transform: translateY(-8px) scale(0.97); } to { opacity: 1; transform: translateY(0) scale(1); } }
@keyframes memberOut { to { opacity: 0; transform: translateX(10px) scale(0.96); } }

.two-col { display: grid; grid-template-columns: 1fr 1fr; gap: 24px; opacity: 0; transform: translateY(10px); animation: slideUp 0.5s ease forwards; animation-delay: var(--delay, 0s); }
.select-wrap { position: relative; }
.custom-select { width: 100%; padding: 13px 40px 13px 18px; border-radius: 14px; border: 1.5px solid #e8ecf4; background: rgba(248,250,252,0.8); font-size: 0.95rem; font-family: 'Plus Jakarta Sans', sans-serif; font-weight: 500; color: #0f172a; appearance: none; cursor: pointer; transition: border-color 0.2s, box-shadow 0.2s; }
.custom-select:focus { border-color: #a5b4fc; box-shadow: 0 0 0 4px rgba(99,102,241,0.1); outline: none; }
.select-arrow { position: absolute; right: 14px; top: 50%; transform: translateY(-50%); pointer-events: none; color: #94a3b8; }

.form-footer { display: flex; gap: 14px; margin-top: 40px; padding-top: 32px; border-top: 1px solid #f1f5f9; }
.btn-submit { display: flex; align-items: center; justify-content: center; gap: 8px; background: linear-gradient(135deg, #4f46e5, #6366f1); color: white; border: none; padding: 15px 36px; border-radius: 14px; font-size: 0.95rem; font-weight: 700; font-family: 'Plus Jakarta Sans', sans-serif; cursor: pointer; box-shadow: 0 4px 16px rgba(79,70,229,0.3); transition: all 0.25s ease; min-width: 160px; }
.btn-submit:hover:not(.loading) { background: linear-gradient(135deg, #4338ca, #4f46e5); box-shadow: 0 6px 24px rgba(79,70,229,0.42); transform: translateY(-2px); }
.btn-submit.loading { opacity: 0.8; cursor: not-allowed; }
.btn-submit-inner { display: flex; align-items: center; gap: 8px; }
.spinner { width: 18px; height: 18px; border: 2.5px solid rgba(255,255,255,0.35); border-top-color: white; border-radius: 50%; animation: spin 0.7s linear infinite; }
@keyframes spin { to { transform: rotate(360deg); } }
.btn-cancel { background: rgba(248,250,252,0.9); color: #64748b; border: 1.5px solid #e2e8f0; padding: 15px 28px; border-radius: 14px; font-size: 0.95rem; font-weight: 600; font-family: 'Plus Jakarta Sans', sans-serif; cursor: pointer; transition: all 0.2s ease; }
.btn-cancel:hover { background: white; border-color: #c7d2fe; color: #4f46e5; }

.advisor-select-row { display: flex; align-items: center; gap: 8px; }
.btn-send-role { display: flex; align-items: center; gap: 5px; background: linear-gradient(135deg, #4f46e5, #6366f1); color: white; border: none; padding: 11px 14px; border-radius: 12px; font-size: 0.78rem; font-weight: 700; cursor: pointer; font-family: 'Plus Jakarta Sans', sans-serif; box-shadow: 0 3px 10px rgba(79,70,229,0.25); transition: all 0.2s ease; white-space: nowrap; flex-shrink: 0; }
.btn-send-role:hover { background: linear-gradient(135deg, #4338ca, #4f46e5); transform: translateY(-1px); }

/* ─── Detail View ──────────────────────────────────── */
.page-header {
  display: flex; align-items: center; justify-content: space-between;
  margin-bottom: 22px;
  opacity: 0; transform: translateY(-10px);
  transition: opacity 0.5s ease, transform 0.5s ease;
}
.page-header.visible { opacity: 1; transform: translateY(0); }
.page-header .btn-back { margin-bottom: 0; opacity: 1; transform: none; }

.header-right { display: flex; align-items: center; gap: 16px; }
.year-badge { font-size: 0.75rem; font-weight: 700; color: #4f46e5; background: #eef2ff; border: 1px solid #c7d2fe; padding: 5px 14px; border-radius: 50px; letter-spacing: 0.3px; }
.status-summary { display: flex; align-items: center; font-size: 0.78rem; font-weight: 700; color: #475569; background: rgba(255,255,255,0.8); backdrop-filter: blur(12px); border: 1px solid rgba(255,255,255,0.9); padding: 6px 16px; border-radius: 50px; gap: 5px; }
.dot { width: 8px; height: 8px; border-radius: 50%; display: inline-block; }
.dot-green  { background: #22c55e; }
.dot-yellow { background: #f59e0b; }
.dot-red    { background: #ef4444; }

.project-title-card {
  display: flex; align-items: center; justify-content: space-between;
  background: rgba(255,255,255,0.88); backdrop-filter: blur(24px);
  border: 1px solid rgba(255,255,255,0.95); border-radius: 22px;
  padding: 24px 32px; margin-bottom: 22px;
  box-shadow: 0 4px 20px rgba(79,70,229,0.07);
  opacity: 0; transform: translateY(14px);
  transition: opacity 0.55s ease 0.1s, transform 0.55s ease 0.1s;
}
.project-title-card.visible { opacity: 1; transform: translateY(0); }

.ptc-left { display: flex; align-items: center; gap: 18px; flex: 1; min-width: 0; }
.ptc-icon { width: 48px; height: 48px; flex-shrink: 0; background: linear-gradient(135deg, #eef2ff, #ddd6fe); border-radius: 14px; display: flex; align-items: center; justify-content: center; color: #4f46e5; box-shadow: 0 3px 10px rgba(79,70,229,0.14); }
.ptc-title-en { font-size: 1.45rem; font-weight: 800; color: #0f172a; letter-spacing: -0.4px; margin: 0 0 3px; }
.ptc-title-th { font-size: 0.9rem; color: #64748b; font-weight: 500; margin: 0; }

.edit-input { display: block; width: 100%; padding: 8px 14px; border-radius: 10px; border: 1.5px solid #a5b4fc; background: #f5f7ff; font-family: 'Plus Jakarta Sans', sans-serif; font-weight: 600; font-size: 0.95rem; color: #0f172a; outline: none; margin-bottom: 6px; transition: border-color 0.2s, box-shadow 0.2s; box-sizing: border-box; }
.edit-input:focus { border-color: #6366f1; box-shadow: 0 0 0 3px rgba(99,102,241,0.12); }
.edit-title-en { font-size: 1.1rem; font-weight: 800; }

.ptc-actions { display: flex; gap: 8px; flex-shrink: 0; margin-left: 16px; }
.btn-edit { display: flex; align-items: center; gap: 6px; background: #eef2ff; color: #4f46e5; border: 1.5px solid #c7d2fe; padding: 9px 16px; border-radius: 10px; font-size: 0.82rem; font-weight: 700; cursor: pointer; font-family: 'Plus Jakarta Sans', sans-serif; transition: all 0.2s; }
.btn-edit:hover { background: #e0e7ff; border-color: #a5b4fc; }
.btn-save { display: flex; align-items: center; gap: 6px; background: linear-gradient(135deg, #22c55e, #16a34a); color: white; border: none; padding: 9px 16px; border-radius: 10px; font-size: 0.82rem; font-weight: 700; cursor: pointer; font-family: 'Plus Jakarta Sans', sans-serif; box-shadow: 0 3px 10px rgba(34,197,94,0.3); transition: all 0.2s; }
.btn-save:hover { transform: translateY(-1px); }
.btn-discard { background: #f8fafc; color: #64748b; border: 1.5px solid #e2e8f0; padding: 9px 14px; border-radius: 10px; font-size: 0.82rem; font-weight: 700; cursor: pointer; font-family: 'Plus Jakarta Sans', sans-serif; transition: all 0.2s; }
.btn-discard:hover { background: white; color: #ef4444; border-color: #fca5a5; }

.main-grid { display: grid; grid-template-columns: 1.1fr 0.9fr; gap: 20px; opacity: 0; transform: translateY(18px); transition: opacity 0.6s ease 0.2s, transform 0.6s ease 0.2s; }
.main-grid.visible { opacity: 1; transform: translateY(0); }

.section-card { background: rgba(255,255,255,0.88); backdrop-filter: blur(24px); border: 1px solid rgba(255,255,255,0.95); border-radius: 22px; padding: 26px 28px; box-shadow: 0 4px 20px rgba(79,70,229,0.06); }
.right-col { display: flex; flex-direction: column; }

.section-header-row { display: flex; align-items: center; justify-content: space-between; margin-bottom: 18px; }
.section-title { display: flex; align-items: center; gap: 8px; font-size: 0.95rem; font-weight: 800; color: #1e293b; margin: 0 0 18px; }
.section-header-row .section-title { margin: 0; }

.btn-edit-sm { display: flex; align-items: center; gap: 5px; background: #eef2ff; color: #4f46e5; border: 1.5px solid #c7d2fe; padding: 6px 12px; border-radius: 8px; font-size: 0.75rem; font-weight: 700; cursor: pointer; font-family: 'Plus Jakarta Sans', sans-serif; transition: all 0.2s; }
.btn-edit-sm:hover { background: #e0e7ff; }

.member-list { display: flex; flex-direction: column; gap: 10px; }
.member-card { display: flex; align-items: center; gap: 14px; border-radius: 16px; padding: 14px 16px; border: 1.5px solid transparent; opacity: 0; transform: translateX(-10px); animation: slideInL 0.4s ease forwards; animation-delay: var(--delay, 0s); transition: box-shadow 0.2s, transform 0.2s; }
.member-card:hover { transform: translateX(0) translateY(-1px); }
@keyframes slideInL { to { opacity: 1; transform: translateX(0); } }

.card-confirmed { background: linear-gradient(135deg, rgba(240,253,244,0.9), rgba(220,252,231,0.7)); border-color: #bbf7d0; box-shadow: 0 2px 10px rgba(34,197,94,0.08); }
.card-pending   { background: linear-gradient(135deg, rgba(255,251,235,0.9), rgba(254,243,199,0.7)); border-color: #fde68a; box-shadow: 0 2px 10px rgba(245,158,11,0.08); }
.card-declined  { background: linear-gradient(135deg, rgba(254,242,242,0.9), rgba(254,226,226,0.7)); border-color: #fecaca; box-shadow: 0 2px 10px rgba(239,68,68,0.08); }

.member-avatar-wrap { position: relative; flex-shrink: 0; }
.member-avatar { width: 44px; height: 44px; border-radius: 13px; display: flex; align-items: center; justify-content: center; font-size: 1rem; font-weight: 800; color: #4f46e5; }
.status-dot-abs { position: absolute; bottom: -2px; right: -2px; width: 13px; height: 13px; border-radius: 50%; border: 2px solid white; }
.sdot-confirmed { background: #22c55e; }
.sdot-pending   { background: #f59e0b; animation: pulse-yellow 2s ease-in-out infinite; }
.sdot-declined  { background: #ef4444; }
@keyframes pulse-yellow { 0%, 100% { box-shadow: 0 0 0 0 rgba(245,158,11,0.5); } 50% { box-shadow: 0 0 0 5px rgba(245,158,11,0); } }

.member-info { flex: 1; min-width: 0; }
.m-name  { font-size: 0.9rem; font-weight: 700; color: #0f172a; margin-bottom: 2px; display: flex; align-items: center; gap: 7px; }
.m-id    { font-size: 0.75rem; color: #94a3b8; font-weight: 600; margin-bottom: 2px; }
.m-email { font-size: 0.73rem; color: #64748b; font-weight: 500; }
.you-badge { font-size: 0.65rem; font-weight: 800; color: #4f46e5; background: #eef2ff; border: 1px solid #c7d2fe; padding: 2px 8px; border-radius: 6px; }

.inline-edit { display: block; width: 100%; padding: 5px 10px; border-radius: 8px; border: 1.5px solid #e2e8f0; background: rgba(255,255,255,0.8); font-family: 'Plus Jakarta Sans', sans-serif; font-size: 0.82rem; font-weight: 600; color: #0f172a; outline: none; margin-bottom: 4px; transition: border-color 0.2s; box-sizing: border-box; }
.inline-edit:focus { border-color: #a5b4fc; background: white; }

.member-status-col { text-align: right; flex-shrink: 0; }
.role-status-col   { text-align: right; flex-shrink: 0; }

.status-pill { display: inline-flex; align-items: center; gap: 5px; font-size: 0.72rem; font-weight: 800; padding: 4px 11px; border-radius: 50px; letter-spacing: 0.3px; }
.pill-dot { width: 6px; height: 6px; border-radius: 50%; background: currentColor; }
.pill-confirmed { background: #dcfce7; color: #16a34a; }
.pill-pending   { background: #fef3c7; color: #d97706; }
.pill-declined  { background: #fee2e2; color: #dc2626; }
.status-time { display: block; font-size: 0.68rem; color: #94a3b8; font-weight: 500; margin-top: 4px; }

.role-list { display: flex; flex-direction: column; gap: 10px; }
.role-card { display: flex; align-items: center; gap: 12px; border-radius: 14px; padding: 13px 15px; border: 1.5px solid transparent; opacity: 0; transform: translateX(10px); animation: slideInR 0.4s ease forwards; animation-delay: var(--delay, 0s); }
@keyframes slideInR { to { opacity: 1; transform: translateX(0); } }
.role-avatar-wrap { position: relative; flex-shrink: 0; }
.role-avatar { width: 40px; height: 40px; border-radius: 12px; display: flex; align-items: center; justify-content: center; font-size: 0.95rem; font-weight: 800; color: #78350f; }
.role-info { flex: 1; min-width: 0; }
.r-name  { font-size: 0.85rem; font-weight: 700; color: #0f172a; margin-bottom: 2px; }
.r-role  { font-size: 0.72rem; color: #94a3b8; font-weight: 600; margin-bottom: 2px; }
.r-email { font-size: 0.70rem; color: #64748b; }

.overall-bar { background: rgba(255,255,255,0.88); backdrop-filter: blur(24px); border: 1px solid rgba(255,255,255,0.95); border-radius: 20px; padding: 22px 28px; margin-top: 20px; box-shadow: 0 4px 16px rgba(79,70,229,0.06); opacity: 0; transform: translateY(12px); transition: opacity 0.6s ease 0.35s, transform 0.6s ease 0.35s; }
.overall-bar.visible { opacity: 1; transform: translateY(0); }
.overall-label { font-size: 0.8rem; font-weight: 800; color: #475569; text-transform: uppercase; letter-spacing: 0.6px; margin-bottom: 12px; }
.progress-track { position: relative; height: 10px; background: #f1f5f9; border-radius: 99px; overflow: hidden; }
.progress-fill-green, .progress-fill-yellow, .progress-fill-red { position: absolute; top: 0; height: 100%; border-radius: 99px; transition: width 1s cubic-bezier(0.34,1.56,0.64,1); }
.progress-fill-green  { background: linear-gradient(90deg, #22c55e, #16a34a); left: 0; }
.progress-fill-yellow { background: linear-gradient(90deg, #f59e0b, #d97706); }
.progress-fill-red    { background: linear-gradient(90deg, #ef4444, #dc2626); }
.overall-stats { display: flex; gap: 20px; margin-top: 10px; font-size: 0.78rem; font-weight: 700; }
.ostat { display: flex; align-items: center; gap: 5px; }
.ostat::before { content: ''; width: 8px; height: 8px; border-radius: 50%; display: inline-block; }
.ostat.green  { color: #16a34a; } .ostat.green::before  { background: #22c55e; }
.ostat.yellow { color: #d97706; } .ostat.yellow::before { background: #f59e0b; }
.ostat.red    { color: #dc2626; } .ostat.red::before    { background: #ef4444; }

/* ─── Modal ────────────────────────────────────────── */
.modal-backdrop { position: fixed; inset: 0; z-index: 9999; background: rgba(15,23,42,0.45); backdrop-filter: blur(6px); display: flex; align-items: center; justify-content: center; padding: 24px; }
.modal-box { background: white; border-radius: 24px; padding: 36px 40px; max-width: 480px; width: 100%; box-shadow: 0 24px 64px rgba(79,70,229,0.18), 0 4px 16px rgba(0,0,0,0.08); border: 1px solid rgba(255,255,255,0.9); }
.modal-icon { width: 52px; height: 52px; background: linear-gradient(135deg, #eef2ff, #ddd6fe); border-radius: 16px; display: flex; align-items: center; justify-content: center; color: #4f46e5; margin-bottom: 18px; }
.modal-title { font-size: 1.35rem; font-weight: 800; color: #0f172a; margin: 0 0 8px; letter-spacing: -0.3px; }
.modal-desc { font-size: 0.9rem; color: #64748b; font-weight: 500; margin: 0; }
.modal-divider { height: 1px; background: #f1f5f9; margin: 22px 0; }

.invitation-notice {
  display: flex;
  flex-direction: column;
  gap: 12px;
  padding: 18px 20px;
  border: 1.5px solid #c7d2fe;
  border-radius: 16px;
  background: #eef2ff;
}
.invitation-notice-header {
  display: flex;
  align-items: center;
  gap: 10px;
  color: #4f46e5;
}
.invitation-notice-title {
  font-size: 0.98rem;
  font-weight: 800;
}
.invitation-notice-desc {
  margin: 0;
  color: #64748b;
  font-size: 0.9rem;
  line-height: 1.6;
}
.invitation-notice-foot {
  display: flex;
  align-items: flex-start;
  gap: 8px;
  padding-top: 10px;
  border-top: 1px solid #dbe2ff;
  color: #5145cd;
  font-size: 0.8rem;
  line-height: 1.5;
}
.invitation-notice-foot svg {
  flex: 0 0 auto;
  margin-top: 1px;
}
.modal-options { display: flex; flex-direction: column; gap: 12px; }
.modal-option { display: flex; align-items: flex-start; gap: 14px; padding: 16px 18px; border-radius: 14px; border: 1.5px solid #e8ecf4; cursor: pointer; transition: all 0.2s ease; background: #f8fafc; }
.modal-option:hover { border-color: #a5b4fc; background: #f5f7ff; }
.modal-option.selected { border-color: #6366f1; background: #eef2ff; }
.modal-option input[type="radio"] { display: none; }
.radio-dot { width: 18px; height: 18px; border-radius: 50%; border: 2px solid #cbd5e1; flex-shrink: 0; margin-top: 2px; transition: all 0.2s; }
.modal-option.selected .radio-dot { border-color: #4f46e5; background: #4f46e5; box-shadow: inset 0 0 0 3px white; }
.option-text { display: flex; flex-direction: column; gap: 3px; }
.option-label { font-size: 0.92rem; font-weight: 700; color: #0f172a; }
.option-sub { font-size: 0.78rem; color: #94a3b8; font-weight: 500; line-height: 1.4; }
.modal-option.selected .option-label { color: #4338ca; }
.modal-actions { display: flex; gap: 12px; margin-top: 28px; }
.modal-btn-cancel { flex: 1; background: #f8fafc; color: #64748b; border: 1.5px solid #e2e8f0; padding: 13px; border-radius: 12px; font-size: 0.92rem; font-weight: 700; font-family: 'Plus Jakarta Sans', sans-serif; cursor: pointer; transition: all 0.2s; }
.modal-btn-cancel:hover { background: white; border-color: #c7d2fe; color: #4f46e5; }
.modal-btn-confirm { flex: 2; background: linear-gradient(135deg, #4f46e5, #6366f1); color: white; border: none; padding: 13px; border-radius: 12px; font-size: 0.92rem; font-weight: 700; font-family: 'Plus Jakarta Sans', sans-serif; cursor: pointer; box-shadow: 0 4px 14px rgba(79,70,229,0.3); transition: all 0.2s; display: flex; align-items: center; justify-content: center; }
.modal-btn-confirm:hover:not(.loading) { background: linear-gradient(135deg, #4338ca, #4f46e5); transform: translateY(-1px); }
.modal-btn-confirm.loading { opacity: 0.75; cursor: not-allowed; }
.modal-fade-enter-active, .modal-fade-leave-active { transition: opacity 0.25s ease; }
.modal-fade-enter-from, .modal-fade-leave-to { opacity: 0; }
.modal-fade-enter-active .modal-box { transition: transform 0.25s ease, opacity 0.25s ease; }
.modal-fade-enter-from .modal-box { transform: scale(0.96) translateY(12px); opacity: 0; }

/* ─── Responsive ───────────────────────────────────── */
@media (max-width: 780px) {
  .main-grid { grid-template-columns: 1fr; }
  .page-header { flex-direction: column; align-items: flex-start; gap: 12px; }
  .project-title-card { flex-direction: column; align-items: flex-start; gap: 14px; }
  .ptc-actions { margin-left: 0; }
  .member-card, .role-card { flex-wrap: wrap; }
  .member-status-col, .role-status-col { width: 100%; text-align: left; margin-top: 4px; }
}
@media (max-width: 720px) {
  .form-card { padding: 30px 22px; }
  .two-col { grid-template-columns: 1fr; }
  .member-fields { grid-template-columns: 1fr; }
  .advisor-select-row { flex-wrap: wrap; }
}


/* Project type selector */
.project-type-section { margin: 8px 0 24px; }
.project-type-options { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 12px; margin-top: 12px; }
.project-type-option { display:flex; align-items:center; gap:12px; width:100%; padding:16px; text-align:left; border:1px solid #e2e8f0; border-radius:16px; background:#f8fafc; color:#172033; cursor:pointer; transition:all .2s ease; }
.project-type-option.selected { border-color:#6558f5; background:#eef0ff; box-shadow:0 0 0 2px rgba(101,88,245,.08); }
.project-type-icon { font-size:22px; }
.project-type-copy { display:flex; flex:1; flex-direction:column; gap:4px; }
.project-type-copy strong { font-size:14px; }
.project-type-copy small { color:#94a3b8; font-size:12px; line-height:1.45; }
.project-type-check { color:#5145e5; font-weight:800; }
@media (max-width: 640px) { .project-type-options { grid-template-columns:1fr; } }

/* {{ t('autoFilled') }} project owner */
.owner-card { margin: 8px 0 24px; animation: slideUp .45s ease both; }
.owner-profile { display:flex; align-items:center; gap:14px; margin-top:12px; padding:16px; border:1px solid #e0e7ff; border-radius:16px; background:linear-gradient(135deg,#f8faff,#f4f3ff); }
.owner-avatar { width:46px; height:46px; flex-shrink:0; display:grid; place-items:center; border-radius:50%; background:linear-gradient(135deg,#4f46e5,#818cf8); color:white; font-weight:800; }
.owner-details { display:flex; flex:1; min-width:0; flex-direction:column; gap:4px; }
.owner-details strong { color:#172033; font-size:.95rem; }
.owner-details span { color:#64748b; font-size:.8rem; overflow-wrap:anywhere; }
.owner-hint { margin:9px 2px 0; color:#94a3b8; font-size:.78rem; }
.owner-profile .creator-label { flex-shrink:0; }
.member-fields input:disabled { background:#f1f5f9; color:#64748b; cursor:not-allowed; opacity:1; }
@media (max-width:600px) { .owner-profile { align-items:flex-start; flex-wrap:wrap; } .owner-profile .creator-label { margin-left:60px; } }


/* Team members: mobile layout fix */
@media (max-width: 600px) {
  .members-list {
    width: 100%;
    min-width: 0;
  }

  .member-row {
    display: grid;
    grid-template-columns: 28px minmax(0, 1fr) auto;
    grid-template-rows: auto auto;
    align-items: start;
    gap: 10px;
    width: 100%;
    min-width: 0;
    padding: 13px;
    overflow: hidden;
  }

  .member-index {
    grid-column: 1;
    grid-row: 1;
    margin-top: 3px;
  }

  .member-actions {
    grid-column: 3;
    grid-row: 1;
    justify-self: end;
    min-width: 0;
  }

  .member-fields {
    grid-column: 1 / -1;
    grid-row: 2;
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    gap: 9px;
    width: 100%;
    min-width: 0;
    flex: none;
  }

  .member-fields .input-wrap {
    width: 100%;
    min-width: 0;
  }

  .member-fields input,
  .member-fields .inline-edit {
    display: block;
    width: 100%;
    min-width: 0;
    box-sizing: border-box;
  }

  .member-fields input:disabled {
    color: #475569;
    -webkit-text-fill-color: #475569;
    opacity: 1;
  }

  .member-actions .creator-label {
    margin: 0;
  }
}

</style>