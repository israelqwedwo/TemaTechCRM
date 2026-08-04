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

  const res = await fetch(`${API_BASE}${path}`, { ...options, headers });
  const data = await res.json().catch(() => ({}));

  if (!res.ok) {
    throw new Error(data.error || 'Request failed');
  }

  return data;
}

export const api = {
  auth: {
    login: (email, password) => request('/auth/login', { method: 'POST', body: JSON.stringify({ email, password }) }),
    register: (name, email, password) => request('/auth/register', { method: 'POST', body: JSON.stringify({ name, email, password }) }),
    me: () => request('/auth/me'),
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
    delete: (id) => request(`/categories/${id}`, { method: 'DELETE' }),
  },
  users: {
    getAll: () => request('/users'),
    getTrash: () => request('/users/trash'),
    updateRole: (id, role) => request(`/users/${id}/role`, { method: 'PUT', body: JSON.stringify({ role }) }),
    updateStatus: (id, is_active) => request(`/users/${id}/status`, { method: 'PUT', body: JSON.stringify({ is_active }) }),
    delete: (id) => request(`/users/${id}`, { method: 'DELETE' }),
    restore: (id) => request(`/users/${id}/restore`, { method: 'PUT' }),
    getReportCards: (studentId) => request(`/users/report-cards${studentId ? `?student_id=${studentId}` : ''}`),
  },
  comments: {
    getByPost: (postId) => request(`/comments/post/${postId}`),
    getPending: () => request('/comments/pending'),
    getMine: () => request('/comments/mine'),
    create: (post_id, content) => request('/comments', { method: 'POST', body: JSON.stringify({ post_id, content }) }),
    updateStatus: (id, status) => request(`/comments/${id}/status`, { method: 'PUT', body: JSON.stringify({ status }) }),
  },
  admissions: {
    getAll: () => request('/admissions'),
    getMy: () => request('/admissions/my'),
    create: (data) => request('/admissions', { method: 'POST', body: JSON.stringify(data) }),
    updateStatus: (id, status) => request(`/admissions/${id}/status`, { method: 'PUT', body: JSON.stringify({ status }) }),
  },
  bookings: {
    getAll: () => request('/bookings'),
    getMy: () => request('/bookings/my'),
    create: (data) => request('/bookings', { method: 'POST', body: JSON.stringify(data) }),
    updateStatus: (id, data) => request(`/bookings/${id}/status`, { method: 'PUT', body: JSON.stringify(data) }),
  },
  portfolios: {
    getPublic: () => request('/portfolios/public'),
    getMy: () => request('/portfolios/my'),
    updateMy: (data) => request('/portfolios/my', { method: 'PUT', body: JSON.stringify(data) }),
    addProject: (data) => request('/portfolios/my/projects', { method: 'POST', body: JSON.stringify(data) }),
    deleteProject: (id) => request(`/portfolios/my/projects/${id}`, { method: 'DELETE' }),
  },
  jobs: {
    getAll: () => request('/jobs'),
    create: (data) => request('/jobs', { method: 'POST', body: JSON.stringify(data) }),
    update: (id, data) => request(`/jobs/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
    delete: (id) => request(`/jobs/${id}`, { method: 'DELETE' }),
    apply: (id, data) => request(`/jobs/${id}/apply`, { method: 'POST', body: JSON.stringify(data) }),
    getApplications: (id) => request(`/jobs/${id}/applications`),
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
  Principal: 'Principal / Studies Director',
  Registrar: 'Registrar',
  Staff: 'Administrative Staff',
  Instructor: 'Workshop Instructor',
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
  PRINCIPAL: 'Principal',
  REGISTRAR: 'Registrar',
  STAFF: 'Staff',
  INSTRUCTOR: 'Instructor',
  STUDENT: 'Student',
  GRADUATE: 'Graduate',
  PAST_STUDENT: 'PastStudent',
  PARENT: 'Parent',
  EMPLOYER: 'Employer',
};
