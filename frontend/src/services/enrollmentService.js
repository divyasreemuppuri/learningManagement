import api from './api';

const enrollmentService = {
  enrollInCourse: async (courseId) => {
    const { data } = await api.post(`/enrollments/${courseId}`);
    return data;
  },

  getMyCourses: async () => {
    const { data } = await api.get('/enrollments/my-courses');
    return data;
  },

  getCourseProgress: async (courseId) => {
    const { data } = await api.get(`/enrollments/${courseId}/progress`);
    return data;
  },

  markLessonComplete: async (lessonId, completed = true) => {
    const { data } = await api.patch(`/lessons/${lessonId}/complete`, { completed });
    return data;
  },

  updateLastAccessed: async (courseId, lessonId) => {
    const { data } = await api.patch(`/enrollments/${courseId}/last-accessed`, { lessonId });
    return data;
  },

  getStudentDashboard: async () => {
    const { data } = await api.get('/dashboard/student');
    return data;
  },

  getInstructorDashboard: async () => {
    const { data } = await api.get('/dashboard/instructor');
    return data;
  },
};

export default enrollmentService;
