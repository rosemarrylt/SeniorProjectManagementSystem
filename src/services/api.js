
export const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000/api').replace(/\/$/, '')
export const API_ORIGIN = API_BASE_URL.replace(/\/api$/, '')

async function request(endpoint, options = {}) {
  const token = localStorage.getItem("auth_token");

  const response = await fetch(`${API_BASE_URL}${endpoint}`, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...options.headers,
    },
  });

  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    throw new Error(data.message || "API request failed");
  }

  return data;
}

// ==========================================
// PROTECTED FILES
// Uploaded PDFs require the Bearer token, so they cannot be opened with a plain <a href>.
// ==========================================
export async function openProtectedFile(fileUrl) {
  if (!fileUrl) return
  const token = localStorage.getItem('auth_token')
  const resolved = /^https?:\/\//i.test(fileUrl)
    ? fileUrl
    : `${API_ORIGIN}${fileUrl.startsWith('/') ? '' : '/'}${fileUrl}`

  // Open the tab synchronously so the browser does not treat it as a blocked pop-up.
  const tab = window.open('', '_blank')
  try {
    const response = await fetch(resolved, {
      headers: token && new URL(resolved, window.location.origin).origin === new URL(API_ORIGIN, window.location.origin).origin
        ? { Authorization: `Bearer ${token}` }
        : {},
    })
    if (!response.ok) {
      const data = await response.json().catch(() => ({}))
      throw new Error(data.message || `Unable to open the file (HTTP ${response.status})`)
    }
    const blob = new Blob([await response.blob()], { type: 'application/pdf' })
    const objectUrl = URL.createObjectURL(blob)
    if (tab) tab.location.href = objectUrl
    else window.location.href = objectUrl
    setTimeout(() => URL.revokeObjectURL(objectUrl), 60_000)
  } catch (error) {
    if (tab) tab.close()
    throw error
  }
}

// ==========================================
// AUTH API
// ==========================================

export const authAPI = {
  // Google OAuth Login
  googleLogin: (credential) =>
    request("/auth/google", {
      method: "POST",
      body: JSON.stringify({ credential }),
    }),

  // Get all active accounts from MongoDB
  getDemoAccounts: () =>
    request("/auth/demo-accounts"),

  // Login with selected MongoDB account
  demoLogin: (userId) =>
    request("/auth/demo-login", {
      method: "POST",
      body: JSON.stringify({ userId }),
    }),

  // Development Login
  devLogin: (studentId) =>
    request("/auth/dev-login", {
      method: "POST",
      body: JSON.stringify({ studentId }),
    }),

  // Get current user
  me: () => request("/auth/me"),
};

// ==========================================
// STUDENT API
// ==========================================

export const studentAPI = {
  getAll: () => request("/students"),

  getProjectStaff: () => request("/students/staff"),
};

// ==========================================
// PROJECT API
// ==========================================

export const projectAPI = {
  getAll: () => request("/projects"),

  getById: (id) => request(`/projects/${id}`),

  getMine: () => request("/projects/my"),

  create: (payload) =>
    request("/projects", {
      method: "POST",
      body: JSON.stringify(payload),
    }),

  update: (id, payload) =>
    request(`/projects/${id}`, {
      method: "PUT",
      body: JSON.stringify(payload),
    }),
};

// ==========================================
// SUBMISSION API (read-only project review)
// ==========================================
export const submissionAPI = {
  getByProject: (projectId) => request(`/submissions/project/${projectId}`),
};

// ==========================================
// PROJECT ARCHIVE API
// ==========================================
export const archiveAPI = {
  // Public read-only list: { data, pagination, years }
  list: (params = {}) => {
    const query = new URLSearchParams();
    Object.entries(params).forEach(([key, value]) => {
      if (value !== undefined && value !== null && value !== '') query.set(key, String(value));
    });
    const suffix = query.toString();
    return request(`/archive${suffix ? `?${suffix}` : ''}`);
  },

  // Admin: all archive-eligible projects with publish state
  adminList: (q = '') => request(`/archive/admin${q ? `?q=${encodeURIComponent(q)}` : ''}`),

  // Admin: publish / unpublish a project in the archive
  setPublished: (projectId, published) =>
    request(`/archive/admin/${encodeURIComponent(projectId)}`, {
      method: 'PATCH',
      body: JSON.stringify({ published }),
    }),

  // Full paper requires login. Returns a PDF Blob (the endpoint checks the Bearer token).
  getPaperBlob: async (projectId) => {
    const token = localStorage.getItem('auth_token');
    const response = await fetch(`${API_BASE_URL}/archive/${encodeURIComponent(projectId)}/paper`, {
      headers: token ? { Authorization: `Bearer ${token}` } : {},
    });

    if (!response.ok) {
      const data = await response.json().catch(() => ({}));
      const error = new Error(data.message || 'Unable to open the paper');
      error.status = response.status;
      throw error;
    }

    const blob = await response.blob();
    return new Blob([blob], { type: 'application/pdf' });
  },
};

// ==========================================
// INVITATION API
// ==========================================

export const invitationAPI = {
  // Get invitations received by a student
  getByStudent: (studentId) =>
    request(`/invitations/${studentId}`),

  // Get all invitations belonging to a project
  getByProject: (projectId) =>
    request(`/invitations/project/${projectId}`),

  // Get invitation details using token
  getByToken: (token) =>
    request(`/invitations/token/${encodeURIComponent(token)}`),

  // Accept invitation using token
  acceptByToken: (token) =>
    request(
      `/invitations/token/${encodeURIComponent(token)}/accept`,
      { method: "PUT" }
    ),

  // Reject invitation using token
  rejectByToken: (token) =>
    request(
      `/invitations/token/${encodeURIComponent(token)}/reject`,
      { method: "PUT" }
    ),

  // Create new invitation
  create: (payload) =>
    request("/invitations", {
      method: "POST",
      body: JSON.stringify(payload),
    }),

  // Create an Advisor / Co-Advisor / Committee invitation.
  createStaff: (payload) =>
    request("/invitations/staff", {
      method: "POST",
      body: JSON.stringify(payload),
    }),

  // Accept invitation using ID
  accept: (id) =>
    request(`/invitations/${id}/accept`, {
      method: "PUT",
    }),

  // Reject invitation using ID
  reject: (id) =>
    request(`/invitations/${id}/reject`, {
      method: "PUT",
    }),
};

// ==========================================
// NOTIFICATION API
// ==========================================

export const notificationAPI = {
  // Get current user's notifications
  getMine: () => request("/notifications"),

  // Mark one notification as read
  markRead: (id) =>
    request(`/notifications/${id}/read`, {
      method: "PATCH",
    }),

  // Mark all notifications as read
  markAllRead: () =>
    request("/notifications/read-all", {
      method: "PATCH",
    }),
};


// ==========================================
// ADMIN USER MANAGEMENT API
// ==========================================

export const adminUserAPI = {
  getAll: (params = {}) => {
    const query = new URLSearchParams();
    Object.entries(params).forEach(([key, value]) => {
      if (value !== undefined && value !== null && value !== '') query.set(key, String(value));
    });
    const suffix = query.toString();
    return request(`/admin/users${suffix ? `?${suffix}` : ''}`);
  },
  create: (payload) => request('/admin/users', { method: 'POST', body: JSON.stringify(payload) }),
  update: (id, payload) => request(`/admin/users/${encodeURIComponent(id)}`, { method: 'PATCH', body: JSON.stringify(payload) }),
  import: (rows) => request('/admin/users/import', { method: 'POST', body: JSON.stringify({ rows }) }),
};


// ==========================================
// ADMIN DEPARTMENT MANAGEMENT API
// ==========================================
export const departmentAPI = {
  getAll: () => request('/admin/departments'),
  create: (payload) => request('/admin/departments', { method: 'POST', body: JSON.stringify(payload) }),
  update: (id, payload) => request(`/admin/departments/${encodeURIComponent(id)}`, { method: 'PATCH', body: JSON.stringify(payload) }),
};


// ==========================================
// ADMIN ACADEMIC TERM SETTINGS API
// ==========================================
export const academicTermAPI = {
  getAll: () => request('/admin/academic-terms'),
  save: (payload) => request('/admin/academic-terms', {
    method: 'PUT',
    body: JSON.stringify(payload),
  }),
};

// ==========================================
// GUIDELINES API
// ==========================================
export const guidelineAPI = {
  getPublic: (params = {}) => {
    const query = new URLSearchParams();
    Object.entries(params).forEach(([key, value]) => {
      if (value !== undefined && value !== null && value !== '') {
        query.set(key, String(value));
      }
    });
    const suffix = query.toString();
    return request(`/guidelines${suffix ? `?${suffix}` : ''}`);
  },
  getAdmin: () => request('/guidelines/admin'),
  create: (payload) => request('/guidelines', {
    method: 'POST',
    body: JSON.stringify(payload),
  }),
  update: (id, payload) => request(`/guidelines/${encodeURIComponent(id)}`, {
    method: 'PUT',
    body: JSON.stringify(payload),
  }),
  remove: (id) => request(`/guidelines/${encodeURIComponent(id)}`, {
    method: 'DELETE',
  }),
};

// ==========================================
// DEGREE PROGRAMS AND LINKED MAJORS Read endpoint is available to app users;
 // mutations are restricted to administrators by the backend.
export const degreeProgramAPI = {
  getAll: () => request('/academic-programs'),
  create: (payload) => request('/academic-programs', { method: 'POST', body: JSON.stringify(payload) }),
  update: (id, payload) => request(`/academic-programs/${encodeURIComponent(id)}`, { method: 'PATCH', body: JSON.stringify(payload) }),
  addMajor: (id, payload) => request(`/academic-programs/${encodeURIComponent(id)}/majors`, { method: 'POST', body: JSON.stringify(payload) }),
  updateMajor: (id, majorId, payload) => request(`/academic-programs/${encodeURIComponent(id)}/majors/${encodeURIComponent(majorId)}`, { method: 'PATCH', body: JSON.stringify(payload) }),
};
