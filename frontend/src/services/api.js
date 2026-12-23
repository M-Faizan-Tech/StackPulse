import axios from 'axios';

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000';

export const TOKEN_KEY = 'stackpulse_token';
export const USER_KEY = 'stackpulse_user';

const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 15000,
  headers: {
    'Content-Type': 'application/json'
  }
});

api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem(TOKEN_KEY);
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

api.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error.response?.status;
    const message =
      error.response?.data?.message ||
      (error.code === 'ERR_NETWORK'
        ? `Cannot reach StackPulse API at ${API_BASE_URL}. Ensure the backend server is running.`
        : error.message || 'An unexpected error occurred.');

    if (status === 401 && !error.config?.url?.includes('/api/auth/login')) {
      localStorage.removeItem(TOKEN_KEY);
      localStorage.removeItem(USER_KEY);
      window.dispatchEvent(new CustomEvent('stackpulse:unauthorized'));
    }

    const enrichedError = new Error(message);
    enrichedError.status = status;
    enrichedError.data = error.response?.data;
    return Promise.reject(enrichedError);
  }
);

export const getErrorMessage = (err) =>
  err?.response?.data?.message || err?.message || 'Something went wrong.';

/* ==========================================
   SYSTEM / HEALTH
========================================== */
export const systemApi = {
  getStatus: () => api.get('/api/status').then((r) => r.data),
  getDbTest: () => api.get('/api/db-test').then((r) => r.data)
};

/* ==========================================
   AUTHENTICATION
========================================== */
export const authApi = {
  login: (payload) => api.post('/api/auth/login', payload).then((r) => r.data),
  register: (payload) => api.post('/api/auth/register', payload).then((r) => r.data),
  forgotPassword: (payload) => api.post('/api/auth/forgot-password', payload).then((r) => r.data),
  resetPassword: (payload) => api.post('/api/auth/reset-password', payload).then((r) => r.data)
};

/* ==========================================
   ADMIN APIs
========================================== */
export const adminApi = {
  // Overview
  getDashboard: () => api.get('/api/admin/dashboard').then((r) => r.data),

  // Clients
  getClients: () => api.get('/api/admin/clients').then((r) => r.data),
  getClient: (id) => api.get(`/api/admin/clients/${id}`).then((r) => r.data),
  createClient: (payload) => api.post('/api/admin/clients', payload).then((r) => r.data),
  updateClient: (id, payload) => api.put(`/api/admin/clients/${id}`, payload).then((r) => r.data),
  deleteClient: (id) => api.delete(`/api/admin/clients/${id}`).then((r) => r.data),

  // Requirements
  getRequirements: () => api.get('/api/admin/requirements').then((r) => r.data),
  getPendingRequirements: () => api.get('/api/admin/requirements/pending').then((r) => r.data),
  getRequirement: (id) => api.get(`/api/admin/requirements/${id}`).then((r) => r.data),
  updateRequirementStatus: (id, approval_status) =>
    api.patch(`/api/admin/requirements/${id}/status`, { approval_status }).then((r) => r.data),
  deleteRequirement: (id) => api.delete(`/api/admin/requirements/${id}`).then((r) => r.data),

  // Deals
  getDeals: () => api.get('/api/admin/deals').then((r) => r.data),
  getDeal: (id) => api.get(`/api/admin/deals/${id}`).then((r) => r.data),
  createDeal: (payload) => api.post('/api/admin/deals', payload).then((r) => r.data),
  updateDeal: (id, payload) => api.put(`/api/admin/deals/${id}`, payload).then((r) => r.data),

  // Milestones
  getMilestones: () => api.get('/api/admin/milestones').then((r) => r.data),
  getMilestone: (id) => api.get(`/api/admin/milestones/${id}`).then((r) => r.data),
  createMilestone: (payload) => api.post('/api/admin/milestones', payload).then((r) => r.data),
  updateMilestone: (id, payload) => api.put(`/api/admin/milestones/${id}`, payload).then((r) => r.data),

  // Invoices & Payments
  getInvoices: () => api.get('/api/admin/invoices').then((r) => r.data),
  getInvoice: (id) => api.get(`/api/admin/invoices/${id}`).then((r) => r.data),
  createInvoice: (payload) => api.post('/api/admin/invoices', payload).then((r) => r.data),
  updateInvoice: (id, payload) => api.put(`/api/admin/invoices/${id}`, payload).then((r) => r.data),
  getInvoicePayments: (id) => api.get(`/api/admin/invoices/${id}/payments`).then((r) => r.data),
  recordInvoicePayment: (id, payload) =>
    api.post(`/api/admin/invoices/${id}/payments`, payload).then((r) => r.data),

  // Developers
  getDevelopers: () => api.get('/api/admin/developers').then((r) => r.data),
  getDeveloper: (id) => api.get(`/api/admin/developers/${id}`).then((r) => r.data),
  createDeveloper: (payload) => api.post('/api/admin/developers', payload).then((r) => r.data),
  provisionDeveloperAccount: (id, payload) =>
    api.post(`/api/admin/developers/${id}/account`, payload).then((r) => r.data),
  updateDeveloper: (id, payload) => api.put(`/api/admin/developers/${id}`, payload).then((r) => r.data),
  deleteDeveloper: (id) => api.delete(`/api/admin/developers/${id}`).then((r) => r.data),

  // Skills
  getSkills: () => api.get('/api/admin/skills').then((r) => r.data),
  createSkill: (payload) => api.post('/api/admin/skills', payload).then((r) => r.data),

  // Vendors
  getVendors: () => api.get('/api/admin/vendors').then((r) => r.data),
  createVendor: (payload) => api.post('/api/admin/vendors', payload).then((r) => r.data),
  updateVendor: (id, payload) => api.put(`/api/admin/vendors/${id}`, payload).then((r) => r.data),

  // Assignments
  getAssignments: () => api.get('/api/admin/assignments').then((r) => r.data),
  createAssignment: (payload) => api.post('/api/admin/assignments', payload).then((r) => r.data),
  updateAssignment: (id, payload) => api.patch(`/api/admin/assignments/${id}`, payload).then((r) => r.data),

  // Tasks
  getTasks: () => api.get('/api/admin/tasks').then((r) => r.data),
  createTask: (payload) => api.post('/api/admin/tasks', payload).then((r) => r.data),
  updateTask: (id, payload) => api.patch(`/api/admin/tasks/${id}`, payload).then((r) => r.data),

  // Attendance
  getAttendance: () => api.get('/api/admin/attendance').then((r) => r.data),
  createAttendance: (payload) => api.post('/api/admin/attendance', payload).then((r) => r.data),
  updateAttendance: (id, payload) => api.put(`/api/admin/attendance/${id}`, payload).then((r) => r.data),

  // Salaries
  getSalaries: () => api.get('/api/admin/salaries').then((r) => r.data),
  createSalary: (payload) => api.post('/api/admin/salaries', payload).then((r) => r.data),
  updateSalaryStatus: (id, payment_status) =>
    api.patch(`/api/admin/salaries/${id}/status`, { payment_status }).then((r) => r.data),

  // Feedback
  getFeedback: () => api.get('/api/admin/feedback').then((r) => r.data),

  // Accounts & Audit Logs
  getAccounts: () => api.get('/api/admin/accounts').then((r) => r.data),
  updateAccountStatus: (id, account_status) =>
    api.patch(`/api/admin/accounts/${id}/status`, { account_status }).then((r) => r.data),
  getAuditLogs: (params) => api.get('/api/admin/audit-logs', { params }).then((r) => r.data),
  getAuditLog: (id) => api.get(`/api/admin/audit-logs/${id}`).then((r) => r.data)
};

/* ==========================================
   CLIENT PORTAL APIs
========================================== */
export const clientApi = {
  getDashboard: () => api.get('/api/client/dashboard').then((r) => r.data),
  getProfile: () => api.get('/api/client/profile').then((r) => r.data),

  getRequirements: () => api.get('/api/client/requirements').then((r) => r.data),
  getRequirement: (id) => api.get(`/api/client/requirements/${id}`).then((r) => r.data),
  createRequirement: (payload) => api.post('/api/client/requirements', payload).then((r) => r.data),
  updateRequirement: (id, payload) => api.put(`/api/client/requirements/${id}`, payload).then((r) => r.data),

  getDeals: () => api.get('/api/client/deals').then((r) => r.data),
  getDeal: (id) => api.get(`/api/client/deals/${id}`).then((r) => r.data),
  getMilestones: () => api.get('/api/client/milestones').then((r) => r.data),

  getInvoices: () => api.get('/api/client/invoices').then((r) => r.data),
  getInvoice: (id) => api.get(`/api/client/invoices/${id}`).then((r) => r.data),
  getInvoicePayments: (id) => api.get(`/api/client/invoices/${id}/payments`).then((r) => r.data),

  getFeedback: () => api.get('/api/client/feedback').then((r) => r.data),
  submitFeedback: (payload) => api.post('/api/client/feedback', payload).then((r) => r.data)
};

/* ==========================================
   DEVELOPER WORKSPACE APIs
========================================== */
export const developerApi = {
  getDashboard: () => api.get('/api/developer/dashboard').then((r) => r.data),
  getAssignments: () => api.get('/api/developer/assignments').then((r) => r.data),
  getTasks: () => api.get('/api/developer/tasks').then((r) => r.data),
  updateTaskStatus: (id, task_status) =>
    api.patch(`/api/developer/tasks/${id}/status`, { task_status }).then((r) => r.data),
  getSkills: () => api.get('/api/developer/skills').then((r) => r.data),
  getAttendance: () => api.get('/api/developer/attendance').then((r) => r.data),
  markAttendance: (payload) => api.post('/api/developer/attendance', payload).then((r) => r.data)
};

export default api;
