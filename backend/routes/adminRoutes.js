const express = require('express');
const { body } = require('express-validator');
const adminController = require('../controllers/adminController');
const categoryController = require('../controllers/categoryController');
const announcementController = require('../controllers/announcementController');
const { protect } = require('../middleware/authMiddleware');
const { authorize } = require('../middleware/roleMiddleware');
const { uploadCategoryImage } = require('../middleware/uploadMiddleware');
const { validateRequest, validateObjectId } = require('../middleware/validationMiddleware');

const router = express.Router();

router.use(protect, authorize('ADMIN'));

router.get('/dashboard', adminController.getAdminDashboard);

router.get('/users', adminController.getUsers);
router.get('/users/:id', validateObjectId('id'), adminController.getUserById);
router.patch(
  '/users/:id/status',
  validateObjectId('id'),
  [body('status').notEmpty().withMessage('Status is required'), validateRequest],
  adminController.updateUserStatus
);
router.patch(
  '/instructors/:id/approval',
  validateObjectId('id'),
  adminController.approveInstructor
);

router.get('/courses', adminController.getAllCoursesAdmin);

router.post(
  '/categories',
  uploadCategoryImage.single('image'),
  [
    body('name').trim().notEmpty().withMessage('Category name is required').isLength({ min: 2, max: 80 }),
    validateRequest,
  ],
  categoryController.createCategory
);
router.put(
  '/categories/:id',
  validateObjectId('id'),
  uploadCategoryImage.single('image'),
  [
    body('name').optional().trim().isLength({ min: 2, max: 80 }),
    validateRequest,
  ],
  categoryController.updateCategory
);
router.delete('/categories/:id', validateObjectId('id'), categoryController.deleteCategory);

router.get('/announcements', adminController.getAdminAnnouncements);
router.post(
  '/announcements',
  [
    body('title').trim().notEmpty().withMessage('Announcement title is required'),
    body('message').trim().notEmpty().withMessage('Announcement message is required'),
    body('targetAudience').optional().isIn(['ALL', 'STUDENTS', 'INSTRUCTORS']),
    validateRequest,
  ],
  announcementController.createAnnouncement
);
router.put(
  '/announcements/:id',
  validateObjectId('id'),
  [
    body('title').optional().trim().notEmpty(),
    body('message').optional().trim().notEmpty(),
    body('targetAudience').optional().isIn(['ALL', 'STUDENTS', 'INSTRUCTORS']),
    validateRequest,
  ],
  announcementController.updateAnnouncement
);
router.delete(
  '/announcements/:id',
  validateObjectId('id'),
  announcementController.deleteAnnouncement
);

module.exports = router;
