const express = require('express');
const dashboardController = require('../controllers/dashboardController');
const { protect } = require('../middleware/authMiddleware');
const { authorize } = require('../middleware/roleMiddleware');

const router = express.Router();

router.get('/public', dashboardController.getPublicStats);
router.get('/student', protect, authorize('STUDENT'), dashboardController.getStudentDashboard);
router.get('/instructor', protect, authorize('INSTRUCTOR'), dashboardController.getInstructorDashboard);
router.get('/admin', protect, authorize('ADMIN'), dashboardController.getAdminDashboard);

module.exports = router;
