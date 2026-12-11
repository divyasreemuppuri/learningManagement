const User = require('../models/User');
const Course = require('../models/Course');
const Enrollment = require('../models/Enrollment');
const Announcement = require('../models/Announcement');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const { sanitizeUser } = require('../services/authService');
const { enrichCoursesWithStats } = require('../services/courseService');
const { buildAdminDashboardData } = require('./dashboardController');

const getAdminDashboard = asyncHandler(async (req, res) => {
  const data = await buildAdminDashboardData();
  res.status(200).json({
    success: true,
    data,
  });
});

const getUsers = asyncHandler(async (req, res) => {
  const { search = '', role, status, page = 1, limit = 15 } = req.query;
  const pageNum = Math.max(1, parseInt(page, 10) || 1);
  const limitNum = Math.min(50, Math.max(1, parseInt(limit, 10) || 15));

  const query = {};
  if (role) query.role = role.toUpperCase();
  if (status) query.status = status.toUpperCase();
  if (search.trim()) {
    const regex = new RegExp(search.trim(), 'i');
    query.$or = [{ name: regex }, { email: regex }];
  }

  const [total, users] = await Promise.all([
    User.countDocuments(query),
    User.find(query)
      .select('-password')
      .sort({ createdAt: -1 })
      .skip((pageNum - 1) * limitNum)
      .limit(limitNum),
  ]);

  res.status(200).json({
    success: true,
    data: {
      users,
      pagination: {
        total,
        page: pageNum,
        limit: limitNum,
        totalPages: Math.ceil(total / limitNum) || 1,
      },
    },
  });
});

const getUserById = asyncHandler(async (req, res) => {
  const user = await User.findById(req.params.id).select('-password');
  if (!user) {
    throw new ApiError(404, 'User not found.');
  }

  let extra = {};
  if (user.role === 'STUDENT') {
    const enrollments = await Enrollment.find({ student: user._id })
      .populate('course', 'title status')
      .lean();
    extra = { enrollmentCount: enrollments.length, enrollments };
  } else if (user.role === 'INSTRUCTOR') {
    const courses = await Course.find({ instructor: user._id })
      .select('title status createdAt')
      .lean();
    extra = { courseCount: courses.length, courses };
  }

  res.status(200).json({
    success: true,
    data: {
      user: sanitizeUser(user),
      ...extra,
    },
  });
});

const updateUserStatus = asyncHandler(async (req, res) => {
  const { status } = req.body;
  const normalizedStatus = String(status || '').toUpperCase();

  if (!['ACTIVE', 'INACTIVE'].includes(normalizedStatus)) {
    throw new ApiError(422, 'Status must be ACTIVE or INACTIVE.');
  }

  if (req.body.role !== undefined) {
    throw new ApiError(403, 'Role modifications are not permitted through status updates.');
  }

  if (req.params.id === req.user._id.toString()) {
    throw new ApiError(400, 'Administrators cannot deactivate their own account.');
  }

  const user = await User.findById(req.params.id).select('-password');
  if (!user) {
    throw new ApiError(404, 'User not found.');
  }

  if (user.role === 'ADMIN') {
    throw new ApiError(403, 'Cannot modify status of another administrator account.');
  }

  user.status = normalizedStatus;
  await user.save();

  res.status(200).json({
    success: true,
    message: `User ${normalizedStatus === 'ACTIVE' ? 'activated' : 'deactivated'} successfully.`,
    data: { user: sanitizeUser(user) },
  });
});

const approveInstructor = asyncHandler(async (req, res) => {
  const { decision, status } = req.body;
  const action = String(decision || status || '').toUpperCase();

  let nextStatus;
  if (action === 'APPROVE' || action === 'ACTIVE') {
    nextStatus = 'ACTIVE';
  } else if (action === 'REJECT' || action === 'REJECTED') {
    nextStatus = 'REJECTED';
  } else {
    throw new ApiError(422, 'Approval decision must be APPROVE (ACTIVE) or REJECT (REJECTED).');
  }

  const user = await User.findById(req.params.id).select('-password');
  if (!user) {
    throw new ApiError(404, 'User not found.');
  }

  if (user.role !== 'INSTRUCTOR') {
    throw new ApiError(400, 'Approval workflow applies only to instructor accounts.');
  }

  user.status = nextStatus;
  await user.save();

  res.status(200).json({
    success: true,
    message: `Instructor registration ${nextStatus === 'ACTIVE' ? 'approved' : 'rejected'}.`,
    data: { user: sanitizeUser(user) },
  });
});

const getAllCoursesAdmin = asyncHandler(async (req, res) => {
  const { search = '', status, category, page = 1, limit = 15 } = req.query;
  const pageNum = Math.max(1, parseInt(page, 10) || 1);
  const limitNum = Math.min(50, Math.max(1, parseInt(limit, 10) || 15));

  const query = {};
  if (status) query.status = status.toUpperCase();
  if (category) query.category = category;
  if (search.trim()) {
    const regex = new RegExp(search.trim(), 'i');
    query.$or = [{ title: regex }, { shortDescription: regex }];
  }

  const [total, docs] = await Promise.all([
    Course.countDocuments(query),
    Course.find(query)
      .populate('category', 'name')
      .populate('instructor', 'name email')
      .sort({ createdAt: -1 })
      .skip((pageNum - 1) * limitNum)
      .limit(limitNum)
      .lean(),
  ]);

  const courses = await enrichCoursesWithStats(docs);

  res.status(200).json({
    success: true,
    data: {
      courses,
      pagination: {
        total,
        page: pageNum,
        limit: limitNum,
        totalPages: Math.ceil(total / limitNum) || 1,
      },
    },
  });
});

const getAdminAnnouncements = asyncHandler(async (req, res) => {
  const announcements = await Announcement.find()
    .populate('createdBy', 'name email')
    .sort({ createdAt: -1 });

  res.status(200).json({
    success: true,
    data: { announcements },
  });
});

module.exports = {
  getAdminDashboard,
  getUsers,
  getUserById,
  updateUserStatus,
  approveInstructor,
  getAllCoursesAdmin,
  getAdminAnnouncements,
};
