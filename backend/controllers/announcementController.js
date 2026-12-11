const Announcement = require('../models/Announcement');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');

const getAnnouncements = asyncHandler(async (req, res) => {
  const filter = {};
  if (!req.user) {
    filter.targetAudience = 'ALL';
  } else if (req.user.role === 'STUDENT') {
    filter.targetAudience = { $in: ['ALL', 'STUDENTS'] };
  } else if (req.user.role === 'INSTRUCTOR') {
    filter.targetAudience = { $in: ['ALL', 'INSTRUCTORS'] };
  }

  const announcements = await Announcement.find(filter)
    .populate('createdBy', 'name role')
    .sort({ createdAt: -1 })
    .limit(25);

  res.status(200).json({
    success: true,
    data: { announcements },
  });
});

const createAnnouncement = asyncHandler(async (req, res) => {
  const { title, message, targetAudience = 'ALL' } = req.body;
  const announcement = await Announcement.create({
    title: title.trim(),
    message: message.trim(),
    targetAudience,
    createdBy: req.user._id,
  });

  const populated = await announcement.populate('createdBy', 'name role');

  res.status(201).json({
    success: true,
    message: 'Announcement published successfully.',
    data: { announcement: populated },
  });
});

const updateAnnouncement = asyncHandler(async (req, res) => {
  const announcement = await Announcement.findById(req.params.id);
  if (!announcement) {
    throw new ApiError(404, 'Announcement not found.');
  }

  if (req.body.title !== undefined) announcement.title = req.body.title.trim();
  if (req.body.message !== undefined) announcement.message = req.body.message.trim();
  if (req.body.targetAudience !== undefined) announcement.targetAudience = req.body.targetAudience;

  await announcement.save();
  const populated = await announcement.populate('createdBy', 'name role');

  res.status(200).json({
    success: true,
    message: 'Announcement updated successfully.',
    data: { announcement: populated },
  });
});

const deleteAnnouncement = asyncHandler(async (req, res) => {
  const announcement = await Announcement.findById(req.params.id);
  if (!announcement) {
    throw new ApiError(404, 'Announcement not found.');
  }

  await announcement.deleteOne();

  res.status(200).json({
    success: true,
    message: 'Announcement deleted successfully.',
  });
});

module.exports = {
  getAnnouncements,
  createAnnouncement,
  updateAnnouncement,
  deleteAnnouncement,
};
