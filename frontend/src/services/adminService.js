import api from './api';

const adminService = {
  getDashboard: async () => {
    const { data } = await api.get('/admin/dashboard');
    return data;
  },

  getUsers: async (params = {}) => {
    const { data } = await api.get('/admin/users', { params });
    return data;
  },

  getUserById: async (id) => {
    const { data } = await api.get(`/admin/users/${id}`);
    return data;
  },

  updateUserStatus: async (id, status) => {
    const { data } = await api.patch(`/admin/users/${id}/status`, { status });
    return data;
  },

  approveInstructor: async (id, decision) => {
    const { data } = await api.patch(`/admin/instructors/${id}/approval`, { decision });
    return data;
  },

  getAllCourses: async (params = {}) => {
    const { data } = await api.get('/admin/courses', { params });
    return data;
  },

  createCategory: async (payload) => {
    const isFormData = payload instanceof FormData;
    const { data } = await api.post('/admin/categories', payload, {
      headers: isFormData ? { 'Content-Type': 'multipart/form-data' } : undefined,
    });
    return data;
  },

  updateCategory: async (id, payload) => {
    const isFormData = payload instanceof FormData;
    const { data } = await api.put(`/admin/categories/${id}`, payload, {
      headers: isFormData ? { 'Content-Type': 'multipart/form-data' } : undefined,
    });
    return data;
  },

  deleteCategory: async (id) => {
    const { data } = await api.delete(`/admin/categories/${id}`);
    return data;
  },

  getAnnouncements: async () => {
    const { data } = await api.get('/admin/announcements');
    return data;
  },

  createAnnouncement: async (payload) => {
    const { data } = await api.post('/admin/announcements', payload);
    return data;
  },

  updateAnnouncement: async (id, payload) => {
    const { data } = await api.put(`/admin/announcements/${id}`, payload);
    return data;
  },

  deleteAnnouncement: async (id) => {
    const { data } = await api.delete(`/admin/announcements/${id}`);
    return data;
  },
};

export default adminService;
