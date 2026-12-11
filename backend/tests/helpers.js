const User = require('../models/User');
const Category = require('../models/Category');
const Course = require('../models/Course');
const Section = require('../models/Section');
const Lesson = require('../models/Lesson');
const Quiz = require('../models/Quiz');
const generateToken = require('../utils/generateToken');

const createUserWithToken = async (overrides = {}) => {
  const defaults = {
    name: 'Test User',
    email: `user-${Date.now()}-${Math.random().toString(36).slice(2, 7)}@learnhub.dev`,
    password: 'Password123',
    role: 'STUDENT',
    status: 'ACTIVE',
  };
  const user = await User.create({ ...defaults, ...overrides });
  const token = generateToken(user);
  return { user, token };
};

const createCategory = async (name = 'Web Development') =>
  Category.create({ name, description: `${name} courses` });

const createPublishedCourseWithContent = async (instructorId, categoryId, overrides = {}) => {
  const course = await Course.create({
    title: 'Node.js API Mastery',
    shortDescription: 'Build secure REST APIs with Express and MongoDB.',
    description: 'Comprehensive guide to backend engineering with Node.js.',
    category: categoryId,
    difficulty: 'INTERMEDIATE',
    instructor: instructorId,
    estimatedDuration: '8 hours',
    status: 'PUBLISHED',
    publishedAt: new Date(),
    ...overrides,
  });

  const section = await Section.create({
    course: course._id,
    title: 'Getting Started',
    order: 1,
  });

  const lesson1 = await Lesson.create({
    course: course._id,
    section: section._id,
    title: 'Express Architecture',
    content: 'Secret enrolled lesson content 1',
    videoUrl: 'https://example.com/video1',
    duration: 15,
    order: 1,
  });

  const lesson2 = await Lesson.create({
    course: course._id,
    section: section._id,
    title: 'Mongoose Queries',
    content: 'Secret enrolled lesson content 2',
    duration: 20,
    order: 2,
  });

  return { course, section, lessons: [lesson1, lesson2] };
};

const createSampleQuiz = async (courseId, overrides = {}) =>
  Quiz.create({
    course: courseId,
    title: 'Module 1 Quiz',
    description: 'Check your backend knowledge',
    duration: 10,
    passingPercentage: 50,
    maxAttempts: 2,
    questions: [
      {
        questionText: 'What does REST stand for?',
        options: [
          'Representational State Transfer',
          'Remote Execution State Tool',
          'Relational Schema Table',
        ],
        correctAnswer: 0,
        marks: 2,
      },
      {
        questionText: 'Which HTTP status code indicates resource creation?',
        options: ['200', '201', '404'],
        correctAnswer: 1,
        marks: 2,
      },
    ],
    ...overrides,
  });

module.exports = {
  createUserWithToken,
  createCategory,
  createPublishedCourseWithContent,
  createSampleQuiz,
};
