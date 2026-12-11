const express = require('express');
const { body } = require('express-validator');
const courseController = require('../controllers/courseController');
const sectionController = require('../controllers/sectionController');
const quizController = require('../controllers/quizController');
const { protect, optionalAuth } = require('../middleware/authMiddleware');
const { authorize } = require('../middleware/roleMiddleware');
const { uploadCourseThumbnail } = require('../middleware/uploadMiddleware');
const { validateRequest, validateObjectId } = require('../middleware/validationMiddleware');

const router = express.Router();

const createCourseValidation = [
  body('title').trim().notEmpty().withMessage('Course title is required').isLength({ min: 3, max: 160 }),
  body('shortDescription').trim().notEmpty().withMessage('Short description is required').isLength({ max: 300 }),
  body('description').trim().notEmpty().withMessage('Detailed description is required'),
  body('category').notEmpty().withMessage('Course category is required').isMongoId().withMessage('Invalid category ID'),
  body('difficulty').optional().isIn(['BEGINNER', 'INTERMEDIATE', 'ADVANCED']),
  body('estimatedDuration').trim().notEmpty().withMessage('Estimated duration is required'),
  validateRequest,
];

const updateCourseValidation = [
  body('title').optional().trim().isLength({ min: 3, max: 160 }),
  body('shortDescription').optional().trim().notEmpty().isLength({ max: 300 }),
  body('description').optional().trim().notEmpty(),
  body('category').optional().isMongoId().withMessage('Invalid category ID'),
  body('difficulty').optional().isIn(['BEGINNER', 'INTERMEDIATE', 'ADVANCED']),
  body('estimatedDuration').optional().trim().notEmpty(),
  validateRequest,
];

router.get('/', optionalAuth, courseController.getCourses);
router.get('/:id', validateObjectId('id'), optionalAuth, courseController.getCourseById);

router.post(
  '/',
  protect,
  authorize('INSTRUCTOR', 'ADMIN'),
  uploadCourseThumbnail.single('thumbnail'),
  createCourseValidation,
  courseController.createCourse
);

router.put(
  '/:id',
  protect,
  authorize('INSTRUCTOR', 'ADMIN'),
  validateObjectId('id'),
  uploadCourseThumbnail.single('thumbnail'),
  updateCourseValidation,
  courseController.updateCourse
);

router.delete(
  '/:id',
  protect,
  authorize('INSTRUCTOR', 'ADMIN'),
  validateObjectId('id'),
  courseController.deleteCourse
);

router.patch(
  '/:id/publish',
  protect,
  authorize('INSTRUCTOR', 'ADMIN'),
  validateObjectId('id'),
  courseController.togglePublishCourse
);

router.get(
  '/:courseId/students',
  protect,
  authorize('INSTRUCTOR', 'ADMIN'),
  validateObjectId('courseId'),
  courseController.getCourseStudents
);

// Nested sections for a course
router.post(
  '/:courseId/sections',
  protect,
  authorize('INSTRUCTOR', 'ADMIN'),
  validateObjectId('courseId'),
  [
    body('title').trim().notEmpty().withMessage('Section title is required'),
    validateRequest,
  ],
  sectionController.createSection
);

router.get(
  '/:courseId/sections',
  validateObjectId('courseId'),
  optionalAuth,
  sectionController.getSectionsByCourse
);

// Nested quizzes for a course
router.post(
  '/:courseId/quizzes',
  protect,
  authorize('INSTRUCTOR', 'ADMIN'),
  validateObjectId('courseId'),
  [
    body('title').trim().notEmpty().withMessage('Quiz title is required'),
    body('questions').isArray({ min: 1 }).withMessage('Quiz must contain at least one question'),
    validateRequest,
  ],
  quizController.createQuiz
);

router.get(
  '/:courseId/quizzes',
  protect,
  validateObjectId('courseId'),
  quizController.getCourseQuizzes
);

module.exports = router;
