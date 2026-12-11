const express = require('express');
const { body } = require('express-validator');
const lessonController = require('../controllers/lessonController');
const { protect } = require('../middleware/authMiddleware');
const { authorize } = require('../middleware/roleMiddleware');
const { uploadLessonResource } = require('../middleware/uploadMiddleware');
const { validateRequest, validateObjectId } = require('../middleware/validationMiddleware');

const router = express.Router();

router.use(protect);

router.get('/:id', validateObjectId('id'), lessonController.getLessonById);

router.put(
  '/:id',
  authorize('INSTRUCTOR', 'ADMIN'),
  validateObjectId('id'),
  uploadLessonResource.single('resource'),
  [
    body('title').optional().trim().notEmpty().withMessage('Lesson title cannot be empty'),
    validateRequest,
  ],
  lessonController.updateLesson
);

router.delete(
  '/:id',
  authorize('INSTRUCTOR', 'ADMIN'),
  validateObjectId('id'),
  lessonController.deleteLesson
);

router.patch(
  '/:id/complete',
  authorize('STUDENT'),
  validateObjectId('id'),
  lessonController.completeLesson
);

module.exports = router;
