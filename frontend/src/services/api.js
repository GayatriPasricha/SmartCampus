import axios from 'axios';

const TOKEN_KEY = 'sc_student_token';
const USER_KEY = 'sc_student_user';

export function getStoredToken() {
  return localStorage.getItem(TOKEN_KEY) || sessionStorage.getItem(TOKEN_KEY);
}

export function getStoredUser() {
  try {
    const raw = localStorage.getItem(USER_KEY) || sessionStorage.getItem(USER_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function saveAuthSession(token, user, rememberMe = true) {
  clearAuthSession();
  const storage = rememberMe ? localStorage : sessionStorage;
  storage.setItem(TOKEN_KEY, token);
  storage.setItem(USER_KEY, JSON.stringify(user));
}

export function clearAuthSession() {
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(USER_KEY);
  sessionStorage.removeItem(TOKEN_KEY);
  sessionStorage.removeItem(USER_KEY);
}

const api = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || '/api',
  headers: {
    'Content-Type': 'application/json',
  },
});

api.interceptors.request.use((config) => {
  const token = getStoredToken();
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401 && !error.config?.url?.includes('/auth/login')) {
      clearAuthSession();
      window.dispatchEvent(new Event('sc:unauthorized'));
    }
    return Promise.reject(error);
  }
);

export const authService = {
  login: (loginId, password) => api.post('/auth/login', { loginId, password }),
  changePassword: (payload) => api.post('/auth/change-password', payload),
  getMe: () => api.get('/auth/me'),
};

export const attendanceService = {
  getOverview: () => api.get('/attendance/overview'),
  getSubjects: () => api.get('/attendance/subjects'),
  getSubjectHistory: (subjectId) => api.get(`/attendance/${subjectId}`),
  getCalendar: (month, year) => api.get('/attendance/calendar', { params: { month, year } }),
  getBunkPlanner: (subjectId) => api.get(`/attendance/bunk-planner/${subjectId}`),
};

export const assignmentService = {
  getAll: (params) => api.get('/assignments', { params }),
  getById: (id) => api.get(`/assignments/${id}`),
  submit: (id, formData) =>
    api.post(`/assignments/${id}/submit`, formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    }),
  getMySubmissions: () => api.get('/submissions/my'),
};

export const materialService = {
  getAll: (params) => api.get('/materials', { params }),
  getById: (id) => api.get(`/materials/${id}`),
};

export const announcementService = {
  getAll: (params) => api.get('/announcements', { params }),
  getById: (id) => api.get(`/announcements/${id}`),
};

export const complaintService = {
  getMy: (params) => api.get('/complaints/my', { params }),
  create: (payload) => api.post('/complaints', payload),
  getById: (id) => api.get(`/complaints/${id}`),
};

export const performanceService = {
  getOverview: () => api.get('/performance/overview'),
  getSubjects: () => api.get('/performance/subjects'),
  getGradeCards: () => api.get('/performance/grade-cards'),
};

export const studentService = {
  getProfile: () => api.get('/students/me'),
  getNotifications: () => api.get('/students/notifications'),
  markNotificationRead: (id) => api.patch(`/students/notifications/${id}/read`),
};

export const teacherService = {
  getOverview: () => api.get('/teacher/overview'),
  getClasses: () => api.get('/teacher/classes'),
  getClassStudents: (offeringId, params) =>
    api.get(`/teacher/classes/${offeringId}/students`, { params }),
  getAttendanceForDate: (params) => api.get('/teacher/attendance', { params }),
  markAttendance: (payload) => api.post('/teacher/attendance', payload),
  getAssignments: () => api.get('/teacher/assignments'),
  getAssignmentSubmissions: (assignmentId) =>
    api.get(`/teacher/assignments/${assignmentId}/submissions`),
  createAssignment: (formData) =>
    api.post('/teacher/assignments', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    }),
  updateAssignment: (id, formData) =>
    api.put(`/teacher/assignments/${id}`, formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    }),
  deleteAssignment: (id) => api.delete(`/teacher/assignments/${id}`),
  getSubmissions: (params) => api.get('/teacher/submissions', { params }),
  gradeSubmission: (id, payload) => api.put(`/teacher/submissions/${id}/grade`, payload),
  getMaterials: () => api.get('/teacher/materials'),
  createMaterial: (formData) =>
    api.post('/teacher/materials', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    }),
  deleteMaterial: (id) => api.delete(`/teacher/materials/${id}`),
  getMarks: (params) => api.get('/teacher/marks', { params }),
  upsertMarks: (payload) => api.post('/teacher/marks', payload),
  toggleMarksVisibility: (payload) => api.patch('/teacher/marks/visibility', payload),
  updateMark: (id, payload) => api.patch(`/teacher/marks/${id}`, payload),
  deleteMark: (id) => api.delete(`/teacher/marks/${id}`),
  getProfile: () => api.get('/teacher/profile'),
  getNotifications: () => api.get('/teacher/notifications'),
  markNotificationRead: (id) => api.patch(`/teacher/notifications/${id}/read`),
};

export async function downloadAuthenticatedFile(endpoint, fallbackFilename = 'download') {
  const res = await api.get(endpoint, { responseType: 'blob' });
  const disposition = res.headers['content-disposition'] || '';
  const match = disposition.match(/filename="?([^"]+)"?/i);
  const filename = match?.[1] || fallbackFilename;
  const blobUrl = URL.createObjectURL(res.data);
  const a = document.createElement('a');
  a.href = blobUrl;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(blobUrl);
}

export const adminService = {
  getOverview: () => api.get('/admin/overview'),
  getMeta: () => api.get('/admin/meta'),
  getStudents: (params) => api.get('/admin/students', { params }),
  createStudent: (payload) => api.post('/admin/students', payload),
  updateStudent: (id, payload) => api.put(`/admin/students/${id}`, payload),
  deleteStudent: (id) => api.delete(`/admin/students/${id}`),
  getTeachers: (params) => api.get('/admin/teachers', { params }),
  createTeacher: (payload) => api.post('/admin/teachers', payload),
  updateTeacher: (id, payload) => api.put(`/admin/teachers/${id}`, payload),
  deleteTeacher: (id) => api.delete(`/admin/teachers/${id}`),
  getMarks: (params) => api.get('/admin/marks', { params }),
  upsertMarks: (payload) => api.post('/admin/marks', payload),
  updateMark: (id, payload) => api.patch(`/admin/marks/${id}`, payload),
  deleteMark: (id) => api.delete(`/admin/marks/${id}`),
  getAnnouncements: () => api.get('/admin/announcements'),
  createAnnouncement: (payload) => api.post('/admin/announcements', payload),
  updateAnnouncement: (id, payload) => api.put(`/admin/announcements/${id}`, payload),
  deleteAnnouncement: (id) => api.delete(`/admin/announcements/${id}`),
  restoreUser: (id) => api.patch(`/admin/users/${id}/restore`),
  getComplaints: (params) => api.get('/admin/complaints', { params }),
  updateComplaint: (id, payload) => api.patch(`/admin/complaints/${id}`, payload),
  createSpecialization: (payload) => api.post('/admin/specializations', payload),
  updateSpecialization: (id, payload) => api.put(`/admin/specializations/${id}`, payload),
  createClassGroup: (payload) => api.post('/admin/class-groups', payload),
  updateClassGroup: (id, payload) => api.put(`/admin/class-groups/${id}`, payload),
  createSubject: (payload) => api.post('/admin/subjects', payload),
  updateSubject: (id, payload) => api.put(`/admin/subjects/${id}`, payload),
  createOffering: (payload) => api.post('/admin/offerings', payload),
  updateOffering: (id, payload) => api.put(`/admin/offerings/${id}`, payload),
};

export default api;
