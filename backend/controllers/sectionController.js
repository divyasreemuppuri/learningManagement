const Course = require('../models/Course');
const Section = require('../models/Section');
const Lesson = require('../models/Lesson');
const Enrollment = require('../models/Enrollment');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const { verifyCourseOwnership } = require('../services/courseService');
const { recalculateEnrollmentProgress } = require('../services/enrollmentService');

const createSection = asyncHandler(async (req, res) => {
  const course = await verifyCourseOwnership(req.params.courseId, req.user);
  const { title, description = '', order } = req.body;

  let sectionOrder = Number(order);
  if (!sectionOrder || sectionOrder < 1) {
    const lastSection = await Section.findOne({ course: course._id }).sort({ order: -1 });
    sectionOrder = lastSection ? lastSection.order + 1 : 1;
  }

  const section = await Section.create({
    course: course._id,
    title: title.trim(),
    description: description.trim(),
    order: sectionOrder,
  });

  res.status(201).json({
    success: true,
    message: 'Section created successfully.',
    data: { section },
  });
});

const getSectionsByCourse = asyncHandler(async (req, res) => {
  const course = await Course.findById(req.params.courseId);
  if (!course) {
    throw new ApiError(404, 'Course not found.');
  }

  const isOwner = req.user && course.instructor.toString() === req.user._id.toString();
  const isAdmin = req.user?.role === 'ADMIN';

  if (course.status !== 'PUBLISHED' && !isOwner && !isAdmin) {
    throw new ApiError(403, 'Cannot view sections of an unpublished course.');
  }

  let isEnrolled = false;
  if (req.user?.role === 'STUDENT') {
    const enr = await Enrollment.findOne({ student: req.user._id, course: course._id });
    isEnrolled = Boolean(enr);
  }

  const canAccessContent = isOwner || isAdmin || isEnrolled;

  const [sections, lessons] = await Promise.all([
    Section.find({ course: course._id }).sort({ order: 1 }).lean(),
    Lesson.find({ course: course._id }).sort({ order: 1 }).lean(),
  ]);

  const lessonsMap = new Map();
  for (const lesson of lessons) {
    const secId = lesson.section.toString();
    if (!lessonsMap.has(secId)) lessonsMap.set(secId, []);
    lessonsMap.get(secId).push(
      canAccessContent
        ? lesson
        : {
            _id: lesson._id,
            title: lesson.title,
            duration: lesson.duration,
            order: lesson.order,
            section: lesson.section,
            isLocked: true,
          }
    );
  }

  const result = sections.map((sec) => ({
    ...sec,
    lessons: lessonsMap.get(sec._id.toString()) || [],
  }));

  res.status(200).json({
    success: true,
    data: { sections: result },
  });
});

const updateSection = asyncHandler(async (req, res) => {
  const section = await Section.findById(req.params.id);
  if (!section) {
    throw new ApiError(404, 'Section not found.');
  }

  await verifyCourseOwnership(section.course, req.user);

  if (req.body.title !== undefined) section.title = req.body.title.trim();
  if (req.body.description !== undefined) section.description = req.body.description.trim();
  if (req.body.order !== undefined) section.order = Number(req.body.order);

  await section.save();

  res.status(200).json({
    success: true,
    message: 'Section updated successfully.',
    data: { section },
  });
});

const deleteSection = asyncHandler(async (req, res) => {
  const section = await Section.findById(req.params.id);
  if (!section) {
    throw new ApiError(404, 'Section not found.');
  }

  await verifyCourseOwnership(section.course, req.user);

  const deletedLessons = await Lesson.find({ section: section._id }).distinct('_id');
  await Lesson.deleteMany({ section: section._id });
  await section.deleteOne();

  if (deletedLessons.length > 0) {
    const enrollments = await Enrollment.find({ course: section.course });
    await Promise.all(
      enrollments.map((enr) => {
        enr.completedLessons = enr.completedLessons.filter(
          (id) => !deletedLessons.some((delId) => delId.equals(id))
        );
        return recalculateEnrollmentProgress(enr);
      })
    );
  }

  res.status(200).json({
    success: true,
    message: 'Section and its lessons deleted successfully.',
  });
});

module.exports = {
  createSection,
  getSectionsByCourse,
  updateSection,
  deleteSection,
};
