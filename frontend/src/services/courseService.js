import api from './api';

const courseService = {
  getCourses: async (params = {}) => {
    const { data } = await api.get('/courses', { params });
    return data;
  },

  getCourseById: async (id) => {
    const { data } = await api.get(`/courses/${id}`);
    return data;
  },

  getMyInstructorCourses: async () => {
    const { data } = await api.get('/users/my-courses');
    return data;
  },

  createCourse: async (payload) => {
    const isFormData = payload instanceof FormData;
    const { data } = await api.post('/courses', payload, {
      headers: isFormData ? { 'Content-Type': 'multipart/form-data' } : undefined,
    });
    return data;
  },

  updateCourse: async (id, payload) => {
    const isFormData = payload instanceof FormData;
    const { data } = await api.put(`/courses/${id}`, payload, {
      headers: isFormData ? { 'Content-Type': 'multipart/form-data' } : undefined,
    });
    return data;
  },

  deleteCourse: async (id) => {
    const { data } = await api.delete(`/courses/${id}`);
    return data;
  },

  togglePublish: async (id, status) => {
    const { data } = await api.patch(`/courses/${id}/publish`, { status });
    return data;
  },

  getCourseStudents: async (courseId) => {
    const { data } = await api.get(`/courses/${courseId}/students`);
    return data;
  },

  getCategories: async () => {
    const { data } = await api.get('/categories');
    return data;
  },

  getPublicStats: async () => {
    const { data } = await api.get('/dashboard/public');
    return data;
  },

  getAnnouncements: async () => {
    const { data } = await api.get('/announcements');
    return data;
  },

  // Sections
  getSections: async (courseId) => {
    const { data } = await api.get(`/courses/${courseId}/sections`);
    return data;
  },

  createSection: async (courseId, payload) => {
    const { data } = await api.post(`/courses/${courseId}/sections`, payload);
    return data;
  },

  updateSection: async (sectionId, payload) => {
    const { data } = await api.put(`/sections/${sectionId}`, payload);
    return data;
  },

  deleteSection: async (sectionId) => {
    const { data } = await api.delete(`/sections/${sectionId}`);
    return data;
  },

  // Lessons
  createLesson: async (sectionId, payload) => {
    const isFormData = payload instanceof FormData;
    const { data } = await api.post(`/sections/${sectionId}/lessons`, payload, {
      headers: isFormData ? { 'Content-Type': 'multipart/form-data' } : undefined,
    });
    return data;
  },

  getLessonById: async (lessonId) => {
    const { data } = await api.get(`/lessons/${lessonId}`);
    return data;
  },

  updateLesson: async (lessonId, payload) => {
    const isFormData = payload instanceof FormData;
    const { data } = await api.put(`/lessons/${lessonId}`, payload, {
      headers: isFormData ? { 'Content-Type': 'multipart/form-data' } : undefined,
    });
    return data;
  },

  deleteLesson: async (lessonId) => {
    const { data } = await api.delete(`/lessons/${lessonId}`);
    return data;
  },
};

export default courseService;
