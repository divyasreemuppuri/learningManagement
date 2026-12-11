const express = require('express');
const { body } = require('express-validator');
const enrollmentController = require('../controllers/enrollmentController');
const { protect } = require('../middleware/authMiddleware');
const { authorize } = require('../middleware/roleMiddleware');
const { validateRequest, validateObjectId } = require('../middleware/validationMiddleware');

const router = express.Router();

router.use(protect, authorize('STUDENT'));

router.get('/my-courses', enrollmentController.getMyEnrollments);

router.post('/:courseId', validateObjectId('courseId'), enrollmentController.enrollInCourse);

router.get(
  '/:courseId/progress',
  validateObjectId('courseId'),
  enrollmentController.getCourseProgress
);

router.patch(
  '/:courseId/last-accessed',
  validateObjectId('courseId'),
  [
    body('lessonId').isMongoId().withMessage('Valid lessonId is required'),
    validateRequest,
  ],
  enrollmentController.updateLastAccessedLesson
);

module.exports = router;
