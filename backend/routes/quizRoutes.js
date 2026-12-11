const express = require('express');
const { body } = require('express-validator');
const quizController = require('../controllers/quizController');
const { protect } = require('../middleware/authMiddleware');
const { authorize } = require('../middleware/roleMiddleware');
const { validateRequest, validateObjectId } = require('../middleware/validationMiddleware');

const router = express.Router();

router.use(protect);

router.get('/:id', validateObjectId('id'), quizController.getQuizById);

router.put(
  '/:id',
  authorize('INSTRUCTOR', 'ADMIN'),
  validateObjectId('id'),
  quizController.updateQuiz
);

router.delete(
  '/:id',
  authorize('INSTRUCTOR', 'ADMIN'),
  validateObjectId('id'),
  quizController.deleteQuiz
);

router.post(
  '/:id/submit',
  authorize('STUDENT'),
  validateObjectId('id'),
  [
    body('answers').isArray({ min: 1 }).withMessage('Answers array cannot be empty'),
    validateRequest,
  ],
  quizController.submitQuiz
);

router.get('/:id/results', validateObjectId('id'), quizController.getQuizResults);

module.exports = router;
