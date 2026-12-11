const Course = require('../models/Course');
const Lesson = require('../models/Lesson');
const Enrollment = require('../models/Enrollment');
const ApiError = require('../utils/ApiError');

/**
 * Enrolls a student in a published course, preventing duplicate enrollments.
 */
const enrollStudent = async (studentId, courseId) => {
  const course = await Course.findById(courseId);
  if (!course) {
    throw new ApiError(404, 'Course not found.');
  }

  if (course.status !== 'PUBLISHED') {
    throw new ApiError(400, 'Cannot enroll in an unpublished course.');
  }

  const existing = await Enrollment.findOne({ student: studentId, course: courseId });
  if (existing) {
    throw new ApiError(409, 'You are already enrolled in this course.');
  }

  const enrollment = await Enrollment.create({
    student: studentId,
    course: courseId,
    status: 'ACTIVE',
    progressPercentage: 0,
  });

  return enrollment;
};

/**
 * Recalculates and saves enrollment progress percentage and completion state.
 */
const recalculateEnrollmentProgress = async (enrollment) => {
  const totalLessons = await Lesson.countDocuments({ course: enrollment.course });

  if (totalLessons === 0) {
    enrollment.progressPercentage = 0;
    enrollment.status = 'ACTIVE';
    enrollment.completedAt = null;
    await enrollment.save();
    return enrollment;
  }

  // Filter out any deleted lesson references
  const validLessonIds = await Lesson.find({ course: enrollment.course }).distinct('_id');
  const validSet = new Set(validLessonIds.map((id) => id.toString()));
  enrollment.completedLessons = enrollment.completedLessons.filter((id) =>
    validSet.has(id.toString())
  );

  const completedCount = enrollment.completedLessons.length;
  const percentage = Math.min(100, Math.round((completedCount / totalLessons) * 100));

  enrollment.progressPercentage = percentage;
  if (percentage === 100) {
    enrollment.status = 'COMPLETED';
    enrollment.completedAt = enrollment.completedAt || new Date();
  } else {
    enrollment.status = 'ACTIVE';
    enrollment.completedAt = null;
  }

  await enrollment.save();
  return enrollment;
};

/**
 * Verifies a student is enrolled in a course and returns the enrollment document.
 */
const requireEnrollment = async (studentId, courseId) => {
  const enrollment = await Enrollment.findOne({ student: studentId, course: courseId });
  if (!enrollment) {
    throw new ApiError(403, 'You must be enrolled in this course to access its materials.');
  }
  return enrollment;
};

module.exports = {
  enrollStudent,
  recalculateEnrollmentProgress,
  requireEnrollment,
};
