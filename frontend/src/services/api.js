import axios from 'axios';
import toast from 'react-hot-toast';

const API_BASE = process.env.REACT_APP_API_URL || 'http://localhost:5000/api';

const api = axios.create({
  baseURL: API_BASE,
  headers: { 'Content-Type': 'application/json' },
});

// Request interceptor - add token
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token');
    if (token) config.headers.Authorization = `Bearer ${token}`;
    return config;
  },
  (error) => Promise.reject(error)
);

// Response interceptor - handle errors
api.interceptors.response.use(
  (response) => response.data,
  (error) => {
    const message = error.response?.data?.message || 'Something went wrong';
    if (error.response?.status === 401) {
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      window.location.href = '/login';
    } else if (error.response?.status !== 404) {
      toast.error(message);
    }
    return Promise.reject(error.response?.data || { message });
  }
);

// Auth
export const authAPI = {
  login: (data) => api.post('/auth/login', data),
  register: (data) => api.post('/auth/register', data),
  getProfile: () => api.get('/auth/profile'),
  changePassword: (data) => api.put('/auth/change-password', data),
  getUsers: (params) => api.get('/auth/users', { params }),
};

// Leaves
export const leavesAPI = {
  getTypes: () => api.get('/leaves/types'),
  apply: (data) => api.post('/leaves/apply', data),
  getMyLeaves: (params) => api.get('/leaves/my', { params }),
  getAllLeaves: (params) => api.get('/leaves', { params }),
  getById: (id) => api.get(`/leaves/${id}`),
  managerAction: (id, data) => api.put(`/leaves/${id}/manager-action`, data),
  hrAction: (id, data) => api.put(`/leaves/${id}/hr-action`, data),
  cancel: (id) => api.put(`/leaves/${id}/cancel`),
  getNotifications: () => api.get('/leaves/notifications/list'),
  markRead: (id) => api.put(`/leaves/notifications/${id}/read`),
};

// Analytics
export const analyticsAPI = {
  getDashboard: () => api.get('/analytics/dashboard'),
  getLeaveBalance: (empId) => api.get(empId ? `/analytics/leave-balance/${empId}` : '/analytics/leave-balance'),
  getDepartmentReport: () => api.get('/analytics/department-report'),
  getEmployeeReport: (params) => api.get('/analytics/employee-report', { params }),
  getMonthlyTrend: (params) => api.get('/analytics/monthly-trend', { params }),
  getTopAbsentees: (params) => api.get('/analytics/top-absentees', { params }),
  getBalanceReport: () => api.get('/analytics/balance-report'),
  getDepartments: () => api.get('/analytics/departments'),
};

export default api;
