const express = require('express');
const userController = require('../controllers/userController');
const { protect } = require('../middleware/authMiddleware');
const { uploadProfileImage } = require('../middleware/uploadMiddleware');
const { validateRequest } = require('../middleware/validationMiddleware');

const router = express.Router();

router.use(protect);

router.get('/profile', userController.getProfile);
router.put(
  '/profile',
  uploadProfileImage.single('profileImage'),
  userController.updateProfileValidation,
  validateRequest,
  userController.updateProfile
);
router.get('/my-courses', userController.getMyCourses);

module.exports = router;
