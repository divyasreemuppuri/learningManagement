const Course = require('../models/Course');
const Section = require('../models/Section');
const Lesson = require('../models/Lesson');
const Enrollment = require('../models/Enrollment');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const { getUploadedFileUrl } = require('../middleware/uploadMiddleware');
const { verifyCourseOwnership } = require('../services/courseService');
const { requireEnrollment, recalculateEnrollmentProgress } = require('../services/enrollmentService');

const verifyLessonReadAccess = async (courseId, user) => {
  const course = await Course.findById(courseId);
  if (!course) {
    throw new ApiError(404, 'Course not found.');
  }

  const isOwner = course.instructor.toString() === user._id.toString();
  const isAdmin = user.role === 'ADMIN';

  if (isOwner || isAdmin) {
    return { course, enrollment: null };
  }

  if (course.status !== 'PUBLISHED') {
    throw new ApiError(403, 'Cannot access lessons of an unpublished course.');
  }

  const enrollment = await requireEnrollment(user._id, course._id);
  return { course, enrollment };
};

const createLesson = asyncHandler(async (req, res) => {
  const section = await Section.findById(req.params.sectionId);
  if (!section) {
    throw new ApiError(404, 'Section not found.');
  }

  await verifyCourseOwnership(section.course, req.user);

  const { title, content = '', videoUrl = '', resourceUrl = '', duration = 0, order } = req.body;

  let lessonOrder = Number(order);
  if (!lessonOrder || lessonOrder < 1) {
    const lastLesson = await Lesson.findOne({ section: section._id }).sort({ order: -1 });
    lessonOrder = lastLesson ? lastLesson.order + 1 : 1;
  }

  const finalResourceUrl = req.file
    ? getUploadedFileUrl(req.file, 'resources')
    : resourceUrl.trim();

  const lesson = await Lesson.create({
    course: section.course,
    section: section._id,
    title: title.trim(),
    content,
    videoUrl: videoUrl.trim(),
    resourceUrl: finalResourceUrl,
    duration: Number(duration) || 0,
    order: lessonOrder,
  });

  // Recalculate progress for enrolled students since total lesson count changed
  const enrollments = await Enrollment.find({ course: section.course });
  await Promise.all(enrollments.map((enr) => recalculateEnrollmentProgress(enr)));

  res.status(201).json({
    success: true,
    message: 'Lesson created successfully.',
    data: { lesson },
  });
});

const getLessonsBySection = asyncHandler(async (req, res) => {
  const section = await Section.findById(req.params.sectionId);
  if (!section) {
    throw new ApiError(404, 'Section not found.');
  }

  await verifyLessonReadAccess(section.course, req.user);

  const lessons = await Lesson.find({ section: section._id }).sort({ order: 1 });

  res.status(200).json({
    success: true,
    data: { lessons },
  });
});

const getLessonById = asyncHandler(async (req, res) => {
  const lesson = await Lesson.findById(req.params.id).populate('section', 'title order');
  if (!lesson) {
    throw new ApiError(404, 'Lesson not found.');
  }

  const { enrollment } = await verifyLessonReadAccess(lesson.course, req.user);

  if (enrollment) {
    enrollment.lastAccessedLesson = lesson._id;
    await enrollment.save();
  }

  res.status(200).json({
    success: true,
    data: { lesson },
  });
});

const updateLesson = asyncHandler(async (req, res) => {
  const lesson = await Lesson.findById(req.params.id);
  if (!lesson) {
    throw new ApiError(404, 'Lesson not found.');
  }

  await verifyCourseOwnership(lesson.course, req.user);

  if (req.body.title !== undefined) lesson.title = req.body.title.trim();
  if (req.body.content !== undefined) lesson.content = req.body.content;
  if (req.body.videoUrl !== undefined) lesson.videoUrl = req.body.videoUrl.trim();
  if (req.body.duration !== undefined) lesson.duration = Number(req.body.duration) || 0;
  if (req.body.order !== undefined) lesson.order = Number(req.body.order);

  if (req.file) {
    lesson.resourceUrl = getUploadedFileUrl(req.file, 'resources');
  } else if (req.body.resourceUrl !== undefined) {
    lesson.resourceUrl = req.body.resourceUrl.trim();
  }

  await lesson.save();

  res.status(200).json({
    success: true,
    message: 'Lesson updated successfully.',
    data: { lesson },
  });
});

const deleteLesson = asyncHandler(async (req, res) => {
  const lesson = await Lesson.findById(req.params.id);
  if (!lesson) {
    throw new ApiError(404, 'Lesson not found.');
  }

  await verifyCourseOwnership(lesson.course, req.user);
  const courseId = lesson.course;
  const lessonId = lesson._id;

  await lesson.deleteOne();

  const enrollments = await Enrollment.find({ course: courseId });
  await Promise.all(
    enrollments.map((enr) => {
      enr.completedLessons = enr.completedLessons.filter((id) => !id.equals(lessonId));
      if (enr.lastAccessedLesson && enr.lastAccessedLesson.equals(lessonId)) {
        enr.lastAccessedLesson = null;
      }
      return recalculateEnrollmentProgress(enr);
    })
  );

  res.status(200).json({
    success: true,
    message: 'Lesson deleted successfully.',
  });
});

const completeLesson = asyncHandler(async (req, res) => {
  const lesson = await Lesson.findById(req.params.id);
  if (!lesson) {
    throw new ApiError(404, 'Lesson not found.');
  }

  const enrollment = await requireEnrollment(req.user._id, lesson.course);

  const markComplete = req.body.completed !== false;
  const alreadyCompleted = enrollment.completedLessons.some((id) => id.equals(lesson._id));

  if (markComplete && !alreadyCompleted) {
    enrollment.completedLessons.push(lesson._id);
  } else if (!markComplete && alreadyCompleted) {
    enrollment.completedLessons = enrollment.completedLessons.filter(
      (id) => !id.equals(lesson._id)
    );
  }

  enrollment.lastAccessedLesson = lesson._id;
  await recalculateEnrollmentProgress(enrollment);

  res.status(200).json({
    success: true,
    message: markComplete ? 'Lesson marked as completed.' : 'Lesson completion removed.',
    data: { enrollment },
  });
});

module.exports = {
  createLesson,
  getLessonsBySection,
  getLessonById,
  updateLesson,
  deleteLesson,
  completeLesson,
};
