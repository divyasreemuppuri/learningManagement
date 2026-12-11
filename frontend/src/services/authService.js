import api from './api';

const authService = {
  register: async (payload) => {
    const { data } = await api.post('/auth/register', payload);
    return data;
  },

  login: async (payload) => {
    const { data } = await api.post('/auth/login', payload);
    return data;
  },

  getMe: async () => {
    const { data } = await api.get('/auth/me');
    return data;
  },

  logout: async () => {
    const { data } = await api.post('/auth/logout');
    return data;
  },

  changePassword: async (payload) => {
    const { data } = await api.patch('/auth/change-password', payload);
    return data;
  },

  getProfile: async () => {
    const { data } = await api.get('/users/profile');
    return data;
  },

  updateProfile: async (formData) => {
    const isFormData = formData instanceof FormData;
    const { data } = await api.put('/users/profile', formData, {
      headers: isFormData ? { 'Content-Type': 'multipart/form-data' } : undefined,
    });
    return data;
  },
};

export default authService;
