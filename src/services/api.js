const API_BASE = '/api';

function getToken() {
  return localStorage.getItem('token');
}

async function request(path, options = {}) {
  const token = getToken();
  const headers = {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...options.headers,
  };

  let res;
  try {
    res = await fetch(`${API_BASE}${path}`, { ...options, headers });
  } catch {
    throw new Error('Cannot reach the server. Check your connection and try again.');
  }
  const data = await res.json().catch(() => ({}));

  if (!res.ok) {
    // An expired or revoked session on an authenticated call: tell the app once so it can sign the user out.
    if (res.status === 401 && token && !path.startsWith('/auth/login')) {
      window.dispatchEvent(new CustomEvent('auth:expired'));
    }
    throw new Error(data.error || 'Request failed');
  }

  return data;
}

export const api = {
  auth: {
    forgotPassword: (email) => request('/auth/forgot', { method: 'POST', body: JSON.stringify({ email }) }),
    resetPassword: (token, password) => request('/auth/reset', { method: 'POST', body: JSON.stringify({ token, password }) }),
    login: (email, password) => request('/auth/login', { method: 'POST', body: JSON.stringify({ email, password }) }),
    register: (name, email, password, requested_role) => request('/auth/register', { method: 'POST', body: JSON.stringify({ name, email, password, requested_role }) }),
    me: () => request('/auth/me'),
    getProfile: () => request('/auth/profile'),
    updateProfile: (data) => request('/auth/profile', { method: 'PUT', body: JSON.stringify(data) }),
    changePassword: (current_password, new_password) => request('/auth/password', { method: 'PUT', body: JSON.stringify({ current_password, new_password }) }),
    deleteProfile: (current_password) => request('/auth/profile', { method: 'DELETE', body: JSON.stringify({ current_password }) }),
    logout: () => request('/auth/logout', { method: 'POST' }),
  },
  dashboard: {
    get: () => request('/dashboard'),
    getPublic: () => request('/dashboard/public'),
    updateSettings: (settings) => request('/dashboard/settings', { method: 'PUT', body: JSON.stringify({ settings }) }),
  },
  posts: {
    getPublic: () => request('/posts/public'),
    getPublicBySlug: (slug) => request(`/posts/public/${slug}`),
    getAll: () => request('/posts'),
    create: (data) => request('/posts', { method: 'POST', body: JSON.stringify(data) }),
    update: (id, data) => request(`/posts/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
    delete: (id) => request(`/posts/${id}`, { method: 'DELETE' }),
    review: (id, decision, note) => request(`/posts/${id}/review`, { method: 'PUT', body: JSON.stringify({ decision, note }) }),
    getMyAccess: () => request('/posts/access/mine'),
    requestAccess: (reason) => request('/posts/access', { method: 'POST', body: JSON.stringify({ reason }) }),
    getAccessRequests: () => request('/posts/access'),
    decideAccess: (id, decision, note) => request(`/posts/access/${id}/decide`, { method: 'POST', body: JSON.stringify({ decision, note }) }),
    revokeAccess: (accountId) => request(`/posts/access/revoke/${accountId}`, { method: 'PUT' }),
  },
  pages: {
    getPublic: () => request('/pages/public'),
    getPublicBySlug: (slug) => request(`/pages/public/${slug}`),
    getAll: () => request('/pages'),
    create: (data) => request('/pages', { method: 'POST', body: JSON.stringify(data) }),
    update: (id, data) => request(`/pages/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
    delete: (id) => request(`/pages/${id}`, { method: 'DELETE' }),
  },
  categories: {
    getAll: () => request('/categories'),
    create: (data) => request('/categories', { method: 'POST', body: JSON.stringify(data) }),
    update: (id, data) => request(`/categories/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
    delete: (id) => request(`/categories/${id}`, { method: 'DELETE' }),
  },
  uploads: {
    image: (file) => new Promise((resolve, reject) => {
      if (!file) return reject(new Error('No file chosen'));
      if (!/^image\/(jpeg|png|webp|gif)$/.test(file.type)) return reject(new Error('Choose a JPG, PNG, WebP or GIF image'));
      if (file.size > 5 * 1024 * 1024) return reject(new Error('Image must be smaller than 5MB'));
      const reader = new FileReader();
      reader.onerror = () => reject(new Error('Could not read the image'));
      reader.onload = () => request('/upload', { method: 'POST', body: JSON.stringify({ name: file.name, type: file.type, data: reader.result }) }).then(resolve, reject);
      reader.readAsDataURL(file);
    }),
  },
  studio: {
    sampleStatus: () => request('/studio/sample'),
    loadSample: () => request('/studio/sample/load', { method: 'POST' }),
    clearSample: () => request('/studio/sample/clear', { method: 'POST' }),
    setBanner: (on) => request('/studio/sample/banner', { method: 'PUT', body: JSON.stringify({ on }) }),
  },
  campus: {
    attendanceClass: (id, date) => request(`/campus/attendance/class/${id}${date ? `?date=${date}` : ''}`),
    saveAttendance: (id, date, marks) => request(`/campus/attendance/class/${id}`, { method: 'PUT', body: JSON.stringify({ date, marks }) }),
    myAttendance: () => request('/campus/attendance/me'),
    wardAttendance: (accountId) => request(`/campus/attendance/ward/${accountId}`),
    timetableClass: (id) => request(`/campus/timetable/class/${id}`),
    saveTimetable: (id, slots) => request(`/campus/timetable/class/${id}`, { method: 'PUT', body: JSON.stringify({ slots }) }),
    myTimetable: (ward) => request(`/campus/timetable/me${ward ? `?ward=${ward}` : ''}`),
    announcements: () => request('/campus/announcements'),
    postAnnouncement: (data) => request('/campus/announcements', { method: 'POST', body: JSON.stringify(data) }),
    deleteAnnouncement: (id) => request(`/campus/announcements/${id}`, { method: 'DELETE' }),
    notifications: () => request('/campus/notifications'),
    markRead: (body) => request('/campus/notifications/read', { method: 'POST', body: JSON.stringify(body) }),
    importStudents: (csv, commit = false) => request('/campus/import/students', { method: 'POST', body: JSON.stringify({ csv, commit }) }),
    importMarks: (id, csv, commit = false) => request(`/campus/import/marks/${id}`, { method: 'POST', body: JSON.stringify({ csv, commit }) }),
    adminOverview: () => request('/campus/admin/overview'),
    backupNow: () => request('/campus/admin/backup', { method: 'POST' }),
    sendEmails: () => request('/campus/admin/send-emails', { method: 'POST' }),
    resetLink: (email) => request('/campus/admin/reset-link', { method: 'POST', body: JSON.stringify({ email }) }),
    downloadBackup: async (name) => {
      const res = await fetch(`${API_BASE}/campus/admin/backup/${encodeURIComponent(name)}`, { headers: { Authorization: `Bearer ${getToken()}` } });
      if (!res.ok) throw new Error('Could not download the backup');
      const url = URL.createObjectURL(await res.blob());
      const a = document.createElement('a'); a.href = url; a.download = name; a.click(); URL.revokeObjectURL(url);
    },
  },
  audit: {
    list: (params = '') => request(`/audit${params}`),
    securityEvents: (limit = 30) => request(`/audit/security-events?limit=${limit}`),
  },
  users: {
    getAll: () => request('/users'),
    create: (data) => request('/users', { method: 'POST', body: JSON.stringify(data) }),
    getTrash: () => request('/users/trash'),
    updateRole: (id, role) => request(`/users/${id}/role`, { method: 'PUT', body: JSON.stringify({ role }) }),
    updateStatus: (id, is_active) => request(`/users/${id}/status`, { method: 'PUT', body: JSON.stringify({ is_active }) }),
    delete: (id) => request(`/users/${id}`, { method: 'DELETE' }),
    restore: (id) => request(`/users/${id}/restore`, { method: 'PUT' }),
    permanentDelete: (id) => request(`/users/${id}/permanent`, { method: 'DELETE' }),
    resetPassword: (id, temporary_password) => request(`/users/${id}/reset-password`, { method: 'POST', body: JSON.stringify({ temporary_password }) }),
    getReportCards: (studentId) => request(`/users/report-cards${studentId ? `?student_id=${studentId}` : ''}`),
    approve: (id, role) => request(`/users/${id}/approve`, { method: 'POST', body: JSON.stringify({ role }) }),
    reject: (id, note) => request(`/users/${id}/reject`, { method: 'POST', body: JSON.stringify({ note }) }),
    getRelationships: () => request('/users/relationships'),
    addRelationship: (parent_account_id, student_account_id, relationship_type = 'parent') => request('/users/relationships', { method: 'POST', body: JSON.stringify({ parent_account_id, student_account_id, relationship_type }) }),
    removeRelationship: (id) => request(`/users/relationships/${id}`, { method: 'DELETE' }),
    getMyWards: () => request('/users/my-wards'),
  },
  comments: {
    getByPost: (postId) => request(`/comments/post/${postId}`),
    getPending: () => request('/comments/pending'),
    getMine: () => request('/comments/mine'),
    create: (post_id, content) => request('/comments', { method: 'POST', body: JSON.stringify({ post_id, content }) }),
    updateStatus: (id, status) => request(`/comments/${id}/status`, { method: 'PUT', body: JSON.stringify({ status }) }),
  },
  academic: {
    getPrograms: () => request('/academic/programs'),
    createProgram: (data) => request('/academic/programs', { method: 'POST', body: JSON.stringify(data) }),
    getProgram: (id) => request(`/academic/programs/${id}`),
    getPeriods: () => request('/academic/periods'),
    createPeriod: (data) => request('/academic/periods', { method: 'POST', body: JSON.stringify(data) }),
    createCourse: (data) => request('/academic/courses', { method: 'POST', body: JSON.stringify(data) }),
    getStudent: (id) => request(`/academic/students/${id}`),
    getMy: () => request('/academic/my'),
    createEnrollment: (data) => request('/academic/enrollments', { method: 'POST', body: JSON.stringify(data) }),
    getMyCurriculum: () => request('/academic/curriculum/my'),
    getCourseCurriculum: (courseId) => request(`/academic/curriculum/course/${courseId}`),
    addCurriculumItem: (data) => request('/academic/curriculum/items', { method: 'POST', body: JSON.stringify(data) }),
    getTeachers: () => request('/academic/teachers'),
    getAssignments: () => request('/academic/assignments'),
    createAssignment: (data) => request('/academic/assignments', { method: 'POST', body: JSON.stringify(data) }),
    getGradebook: (id) => request(`/academic/gradebook/${id}`),
    createAssessment: (id, data) => request(`/academic/gradebook/${id}/assessments`, { method: 'POST', body: JSON.stringify(data) }),
    saveGrade: (id, data) => request(`/academic/gradebook/${id}/results`, { method: 'PUT', body: JSON.stringify(data) }),
    updateAssessment: (id, aid, data) => request(`/academic/gradebook/${id}/assessments/${aid}`, { method: 'PUT', body: JSON.stringify(data) }),
    deleteAssessment: (id, aid) => request(`/academic/gradebook/${id}/assessments/${aid}`, { method: 'DELETE' }),
    saveMarks: (id, assessment_id, marks) => request(`/academic/gradebook/${id}/results/bulk`, { method: 'PUT', body: JSON.stringify({ assessment_id, marks }) }),
    submitGradebook: (id) => request(`/academic/gradebook/${id}/submit`, { method: 'POST' }),
    reviewGradebook: (id, data) => request(`/academic/gradebook/${id}/review`, { method: 'POST', body: JSON.stringify(data) }),
    publishGradebook: (id) => request(`/academic/gradebook/${id}/publish`, { method: 'POST' }),
    getGradingRules: () => request('/academic/grading-rules'),
    createGradingRule: (data) => request('/academic/grading-rules', { method: 'POST', body: JSON.stringify(data) }),
    getMyReportCard: () => request('/academic/report-card/my'),
    getWardReportCard: (accountId) => request(`/academic/report-card/ward/${accountId}`),
    getStudentReportCard: (studentProfileId) => request(`/academic/report-card/student/${studentProfileId}`),
    getStudents: () => request('/academic/students'),
    updateProgram: (id, data) => request(`/academic/programs/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
    updateCourse: (id, data) => request(`/academic/courses/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
    updatePeriod: (id, data) => request(`/academic/periods/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
    reopenGradebook: (id, note) => request(`/academic/gradebook/${id}/reopen`, { method: 'POST', body: JSON.stringify({ note }) }),
    updateGradingRule: (id, data) => request(`/academic/grading-rules/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
    removeAssignment: (id) => request(`/academic/assignments/${id}`, { method: 'DELETE' }),
  },
  admissions: {
    getAll: () => request('/admissions'),
    getMy: () => request('/admissions/my'),
    create: (data) => request('/admissions', { method: 'POST', body: JSON.stringify(data) }),
    updateStatus: (id, status, decision_note) => request(`/admissions/${id}/status`, { method: 'PUT', body: JSON.stringify({ status, decision_note, note: decision_note }) }),
  },
  services: {
    getCatalog: () => request('/services/catalog'),
    getMyRequests: () => request('/services/requests/my'),
    getRequests: () => request('/services/requests'),
    getRequest: (id) => request(`/services/requests/${id}`),
    createRequest: (data) => request('/services/requests', { method: 'POST', body: JSON.stringify(data) }),
    createQuote: (id, data) => request(`/services/requests/${id}/quotes`, { method: 'POST', body: JSON.stringify(data) }),
    decideQuote: (id, decision) => request(`/services/quotes/${id}/decision`, { method: 'POST', body: JSON.stringify({ decision }) }),
    createContract: (quoteId) => request(`/services/quotes/${quoteId}/contract`, { method: 'POST' }),
    confirmPayment: (contractId) => request(`/services/contracts/${contractId}/payment-confirmed`, { method: 'POST' }),
    assign: (contractId, data) => request(`/services/contracts/${contractId}/assign`, { method: 'POST', body: JSON.stringify(data) }),
    addUpdate: (contractId, data) => request(`/services/contracts/${contractId}/updates`, { method: 'POST', body: JSON.stringify(data) }),
    inspect: (contractId, data) => request(`/services/contracts/${contractId}/inspection`, { method: 'POST', body: JSON.stringify(data) }),
  },
  bookings: {
    getAll: () => request('/bookings'),
    getMy: () => request('/bookings/my'),
    create: (data) => request('/bookings', { method: 'POST', body: JSON.stringify(data) }),
    updateStatus: (id, data) => request(`/bookings/${id}/status`, { method: 'PUT', body: JSON.stringify(data) }),
  },
  portfolios: {
    getPublic: () => request('/portfolios/public'),
    getDirectory: () => request('/portfolios/directory'),
    getMy: () => request('/portfolios/my'),
    updateMy: (data) => request('/portfolios/my', { method: 'PUT', body: JSON.stringify(data) }),
    addProject: (data) => request('/portfolios/my/projects', { method: 'POST', body: JSON.stringify(data) }),
    deleteProject: (id) => request(`/portfolios/my/projects/${id}`, { method: 'DELETE' }),
  },
  journey: {
    getMy: () => request('/journey/my'),
    getStudent: (studentProfileId) => request(`/journey/students/${studentProfileId}`),
  },
  career: {
    getSkills: () => request('/career/skills'),
    getCertifications: () => request('/career/certifications'),
    getMy: () => request('/career/my'),
    addSkill: (data) => request('/career/my/skills', { method: 'POST', body: JSON.stringify(data) }),
    removeSkill: (skillId) => request(`/career/my/skills/${skillId}`, { method: 'DELETE' }),
    addCertification: (data) => request('/career/my/certifications', { method: 'POST', body: JSON.stringify(data) }),
    verifyPortfolio: (id, data) => request(`/career/${id}/verify`, { method: 'POST', body: JSON.stringify(data) }),
    verifyProject: (id, data) => request(`/career/projects/${id}/verify`, { method: 'POST', body: JSON.stringify(data) }),
    getEmployers: () => request('/career/employers'),
    getEmploymentOutcomes: (studentProfileId) => request(`/career/employment-outcomes/${studentProfileId}`),
    addEmploymentOutcome: (data) => request('/career/employment-outcomes', { method: 'POST', body: JSON.stringify(data) }),
  },
  jobs: {
    getAll: () => request('/jobs'),
    getMine: () => request('/jobs/mine'),
    create: (data) => request('/jobs', { method: 'POST', body: JSON.stringify(data) }),
    update: (id, data) => request(`/jobs/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
    delete: (id, confirm = false) => request(`/jobs/${id}${confirm ? '?confirm=yes' : ''}`, { method: 'DELETE' }),
    apply: (id, data) => request(`/jobs/${id}/apply`, { method: 'POST', body: JSON.stringify(data) }),
    getApplications: (id) => request(`/jobs/${id}/applications`),
    setStatus: (id, status) => request(`/jobs/${id}/status`, { method: 'PUT', body: JSON.stringify({ status }) }),
    setApplicationStatus: (applicationId, status, note) => request(`/jobs/applications/${applicationId}`, { method: 'PUT', body: JSON.stringify({ status, note }) }),
    getMyApplications: () => request('/jobs/my-applications'),
  },
  crm: {
    getLeads: () => request('/crm/leads'),
    createLead: (data) => request('/crm/leads', { method: 'POST', body: JSON.stringify(data) }),
    updateLeadStatus: (id, status) => request(`/crm/leads/${id}/status`, { method: 'PUT', body: JSON.stringify({ status }) }),
  },
  tickets: {
    getAll: () => request('/tickets'),
    create: (data) => request('/tickets', { method: 'POST', body: JSON.stringify(data) }),
    updateStatus: (id, status) => request(`/tickets/${id}/status`, { method: 'PUT', body: JSON.stringify({ status }) }),
  },
  payments: {
    getMy: () => request('/payments/my'),
    getAll: () => request('/payments'),
    create: (data) => request('/payments', { method: 'POST', body: JSON.stringify(data) }),
  },
};

export const ROLE_LABELS = {
  super_admin: 'Super Admin',
  editor: 'Editor',
  author: 'Author',
  moderator: 'Moderator',
  subscriber: 'Subscriber',
  Customer: 'Customer / Service User',
  Principal: 'Principal / Studies Director',
  Registrar: 'Registrar',
  Staff: 'Administrative Staff',
  Instructor: 'Workshop Instructor / Teacher',
  Teacher: 'Teacher',
  Student: 'Student',
  Graduate: 'TTI Graduate',
  PastStudent: 'Past Student / Graduate',
  Parent: 'Parent / Guardian',
  Employer: 'Recruiter / Employer',
};

export const ROLES = {
  SUPER_ADMIN: 'super_admin',
  EDITOR: 'editor',
  AUTHOR: 'author',
  MODERATOR: 'moderator',
  SUBSCRIBER: 'subscriber',
  CUSTOMER: 'Customer',
  PRINCIPAL: 'Principal',
  REGISTRAR: 'Registrar',
  STAFF: 'Staff',
  INSTRUCTOR: 'Instructor',
  TEACHER: 'Teacher',
  STUDENT: 'Student',
  GRADUATE: 'Graduate',
  PAST_STUDENT: 'PastStudent',
  PARENT: 'Parent',
  EMPLOYER: 'Employer',
};
