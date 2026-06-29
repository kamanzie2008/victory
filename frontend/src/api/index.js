import axios from 'axios';

const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:5000/api/v1';

const api = axios.create({
  baseURL: API_BASE,
  headers: { 'Content-Type': 'application/json' },
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('vasirams_token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

api.interceptors.response.use(
  (res) => res,
  (err) => {
    if (err.response?.status === 401) {
      localStorage.removeItem('vasirams_token');
      localStorage.removeItem('vasirams_user');
      window.location.href = '/login';
    }
    return Promise.reject(err);
  }
);

// Auth
export const authAPI = {
  register: (d) => api.post('/auth/register', d),
  login: (d) => api.post('/auth/login', d),
  profile: () => api.get('/auth/profile'),
  changePassword: (d) => api.put('/auth/change-password', d),
};

// Users
export const usersAPI = {
  getAll: () => api.get('/users'),
  create: (d) => api.post('/users', d),
  update: (id, d) => api.put(`/users/${id}`, d),
  delete: (id) => api.delete(`/users/${id}`),
};

// Academic Years
export const academicAPI = {
  getAll: () => api.get('/academic-years'),
  getActive: () => api.get('/academic-years/active'),
  create: (d) => api.post('/academic-years', d),
  updateStatus: (id, status) => api.put(`/academic-years/${id}/status`, { status }),
  getTerms: (academic_year_id) => api.get('/terms', { params: { academic_year_id } }),
  openTerm: (id) => api.post(`/terms/${id}/open`),
  closeTerm: (id) => api.post(`/terms/${id}/close`),
};

// Classes
export const classesAPI = {
  getAll: () => api.get('/classes'),
  create: (d) => api.post('/classes', d),
  update: (id, d) => api.put(`/classes/${id}`, d),
  delete: (id) => api.delete(`/classes/${id}`),
};

// Subjects
export const subjectsAPI = {
  getAll: () => api.get('/subjects'),
  create: (d) => api.post('/subjects', d),
  update: (id, d) => api.put(`/subjects/${id}`, d),
};

// Departments
export const depsAPI = {
  getAll: () => api.get('/departments'),
  create: (d) => api.post('/departments', d),
};

// Students
export const studentsAPI = {
  getAll: (params) => api.get('/students', { params }),
  getById: (id) => api.get(`/students/${id}`),
  create: (d) => api.post('/students', d),
  update: (id, d) => api.put(`/students/${id}`, d),
  updateStatus: (id, status) => api.put(`/students/${id}/status`, { status }),
  delete: (id) => api.delete(`/students/${id}`),
  getHistory: (id) => api.get(`/students/${id}/history`),
};

// Teachers
export const teachersAPI = {
  getAll: () => api.get('/teachers'),
  getById: (id) => api.get(`/teachers/${id}`),
  create: (d) => api.post('/teachers', d),
  update: (id, d) => api.put(`/teachers/${id}`, d),
  assign: (d) => api.post('/teachers/assign', d),
  removeAssignment: (id) => api.delete(`/teachers/assignments/${id}`),
  myAssignments: (params) => api.get('/teachers/my-assignments', { params }),
  dashboard: () => api.get('/teachers/dashboard'),
};

// Marks
export const marksAPI = {
  getForClass: (params) => api.get('/marks', { params }),
  getStudents: (params) => api.get('/marks/students', { params }),
  getMissing: (params) => api.get('/marks/missing', { params }),
  enter: (d) => api.post('/marks/enter', d),
  submit: (d) => api.post('/marks/submit', d),
  approve: (d) => api.post('/marks/approve', d),
};

// Reports
export const reportsAPI = {
  getCard: (sid, ayid, tid) => api.get(`/reports/student/${sid}/${ayid}/${tid}`),
  getClass: (params) => api.get('/reports/class', { params }),
};

// Promotions
export const promotionsAPI = {
  promote: (d) => api.post('/promotions', d),
};

// Analytics
export const analyticsAPI = {
  get: () => api.get('/analytics'),
  auditLogs: () => api.get('/audit-logs'),
};

export default api;
