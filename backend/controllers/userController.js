const { body } = require('express-validator');
const User = require('../models/User');
const Course = require('../models/Course');
const Enrollment = require('../models/Enrollment');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const { sanitizeUser } = require('../services/authService');
const { getUploadedFileUrl } = require('../middleware/uploadMiddleware');

const getProfile = asyncHandler(async (req, res) => {
  res.status(200).json({
    success: true,
    data: {
      user: sanitizeUser(req.user),
    },
  });
});

const updateProfile = asyncHandler(async (req, res) => {
  if (req.body.role !== undefined || req.body.status !== undefined) {
    throw new ApiError(403, 'Users cannot modify their own role or account status.');
  }

  const user = await User.findById(req.user._id);
  if (!user) {
    throw new ApiError(404, 'User not found.');
  }

  if (req.body.name !== undefined) {
    user.name = req.body.name.trim();
  }
  if (req.body.bio !== undefined) {
    user.bio = req.body.bio.trim();
  }
  if (req.file) {
    user.profileImage = getUploadedFileUrl(req.file, 'profiles');
  }

  await user.save();

  res.status(200).json({
    success: true,
    message: 'Profile updated successfully.',
    data: {
      user: sanitizeUser(user),
    },
  });
});

const getMyCourses = asyncHandler(async (req, res) => {
  if (req.user.role === 'STUDENT') {
    const enrollments = await Enrollment.find({ student: req.user._id })
      .populate({
        path: 'course',
        populate: [
          { path: 'category', select: 'name' },
          { path: 'instructor', select: 'name profileImage' },
        ],
      })
      .sort({ updatedAt: -1 });

    return res.status(200).json({
      success: true,
      data: {
        enrollments,
      },
    });
  }

  const filter = req.user.role === 'INSTRUCTOR' ? { instructor: req.user._id } : {};
  const courses = await Course.find(filter)
    .populate('category', 'name')
    .populate('instructor', 'name email profileImage')
    .sort({ createdAt: -1 })
    .lean();

  const courseIds = courses.map((c) => c._id);
  const enrollmentCounts = await Enrollment.aggregate([
    { $match: { course: { $in: courseIds } } },
    { $group: { _id: '$course', count: { $sum: 1 } } },
  ]);

  const countMap = new Map(enrollmentCounts.map((item) => [item._id.toString(), item.count]));
  const enrichedCourses = courses.map((course) => ({
    ...course,
    enrollmentCount: countMap.get(course._id.toString()) || 0,
  }));

  res.status(200).json({
    success: true,
    data: {
      courses: enrichedCourses,
    },
  });
});

const updateProfileValidation = [
  body('name')
    .optional()
    .trim()
    .isLength({ min: 2, max: 100 })
    .withMessage('Name must be between 2 and 100 characters'),
  body('bio')
    .optional()
    .trim()
    .isLength({ max: 500 })
    .withMessage('Bio cannot exceed 500 characters'),
];

module.exports = {
  getProfile,
  updateProfile,
  getMyCourses,
  updateProfileValidation,
};
