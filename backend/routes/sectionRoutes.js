const express = require('express');
const { body } = require('express-validator');
const sectionController = require('../controllers/sectionController');
const lessonController = require('../controllers/lessonController');
const { protect } = require('../middleware/authMiddleware');
const { authorize } = require('../middleware/roleMiddleware');
const { uploadLessonResource } = require('../middleware/uploadMiddleware');
const { validateRequest, validateObjectId } = require('../middleware/validationMiddleware');

const router = express.Router();

router.put(
  '/:id',
  protect,
  authorize('INSTRUCTOR', 'ADMIN'),
  validateObjectId('id'),
  [
    body('title').optional().trim().notEmpty().withMessage('Section title cannot be empty'),
    validateRequest,
  ],
  sectionController.updateSection
);

router.delete(
  '/:id',
  protect,
  authorize('INSTRUCTOR', 'ADMIN'),
  validateObjectId('id'),
  sectionController.deleteSection
);

// Nested lessons inside a section
router.post(
  '/:sectionId/lessons',
  protect,
  authorize('INSTRUCTOR', 'ADMIN'),
  validateObjectId('sectionId'),
  uploadLessonResource.single('resource'),
  [
    body('title').trim().notEmpty().withMessage('Lesson title is required'),
    validateRequest,
  ],
  lessonController.createLesson
);

router.get(
  '/:sectionId/lessons',
  protect,
  validateObjectId('sectionId'),
  lessonController.getLessonsBySection
);

module.exports = router;
