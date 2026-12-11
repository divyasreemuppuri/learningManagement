import api from './api';

const quizService = {
  getCourseQuizzes: async (courseId) => {
    const { data } = await api.get(`/courses/${courseId}/quizzes`);
    return data;
  },

  createQuiz: async (courseId, payload) => {
    const { data } = await api.post(`/courses/${courseId}/quizzes`, payload);
    return data;
  },

  getQuizById: async (quizId) => {
    const { data } = await api.get(`/quizzes/${quizId}`);
    return data;
  },

  updateQuiz: async (quizId, payload) => {
    const { data } = await api.put(`/quizzes/${quizId}`, payload);
    return data;
  },

  deleteQuiz: async (quizId) => {
    const { data } = await api.delete(`/quizzes/${quizId}`);
    return data;
  },

  submitQuiz: async (quizId, answers) => {
    const { data } = await api.post(`/quizzes/${quizId}/submit`, { answers });
    return data;
  },

  getQuizResults: async (quizId) => {
    const { data } = await api.get(`/quizzes/${quizId}/results`);
    return data;
  },
};

export default quizService;
