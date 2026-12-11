const express = require('express');
const { body } = require('express-validator');
const authController = require('../controllers/authController');
const { protect } = require('../middleware/authMiddleware');
const { validateRequest } = require('../middleware/validationMiddleware');

const router = express.Router();

const strongPasswordValidator = (field) =>
  body(field)
    .isString()
    .isLength({ min: 8 })
    .withMessage('Password must be at least 8 characters long')
    .matches(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d).+$/)
    .withMessage('Password must contain at least one uppercase letter, one lowercase letter, and one number');

router.post(
  '/register',
  [
    body('name').trim().notEmpty().withMessage('Full name is required').isLength({ min: 2, max: 100 }),
    body('email').trim().isEmail().withMessage('Please provide a valid email address'),
    strongPasswordValidator('password'),
    body('confirmPassword').notEmpty().withMessage('Confirm password is required'),
    validateRequest,
  ],
  authController.register
);

router.post(
  '/login',
  [
    body('email').trim().isEmail().withMessage('Please provide a valid email address'),
    body('password').notEmpty().withMessage('Password is required'),
    validateRequest,
  ],
  authController.login
);

router.get('/me', protect, authController.getMe);

router.post('/logout', protect, authController.logout);

router.patch(
  '/change-password',
  protect,
  [
    body('currentPassword').notEmpty().withMessage('Current password is required'),
    strongPasswordValidator('newPassword'),
    body('confirmNewPassword').notEmpty().withMessage('Password confirmation is required'),
    validateRequest,
  ],
  authController.changePassword
);

module.exports = router;
