const Course = require('../models/Course');
const Section = require('../models/Section');
const Lesson = require('../models/Lesson');
const Enrollment = require('../models/Enrollment');
const Quiz = require('../models/Quiz');
const QuizAttempt = require('../models/QuizAttempt');
const ApiError = require('../utils/ApiError');

/**
 * Verifies that the course exists and the current user is its owner or an ADMIN.
 */
const verifyCourseOwnership = async (courseId, user) => {
  const course = await Course.findById(courseId);
  if (!course) {
    throw new ApiError(404, 'Course not found.');
  }

  const isOwner = course.instructor.toString() === user._id.toString();
  if (user.role !== 'ADMIN' && !isOwner) {
    throw new ApiError(403, 'You do not have permission to modify this course.');
  }

  return course;
};

/**
 * Normalizes array fields that may arrive as JSON strings, arrays, or newline/comma-separated text.
 */
const parseStringList = (value) => {
  if (!value) return [];
  if (Array.isArray(value)) {
    return value.map((item) => String(item).trim()).filter(Boolean);
  }
  if (typeof value === 'string') {
    const trimmed = value.trim();
    if (!trimmed) return [];
    if (trimmed.startsWith('[')) {
      try {
        const parsed = JSON.parse(trimmed);
        if (Array.isArray(parsed)) {
          return parsed.map((item) => String(item).trim()).filter(Boolean);
        }
      } catch {
        // Fall through to delimiter splitting
      }
    }
    return trimmed
      .split(/\r?\n|,/)
      .map((item) => item.trim())
      .filter(Boolean);
  }
  return [];
};

/**
 * Enriches a list of lean courses with enrollment, section, and lesson counts.
 */
const enrichCoursesWithStats = async (courses) => {
  if (!courses.length) return [];
  const courseIds = courses.map((c) => c._id);

  const [enrollmentsAgg, sectionsAgg, lessonsAgg] = await Promise.all([
    Enrollment.aggregate([
      { $match: { course: { $in: courseIds } } },
      { $group: { _id: '$course', count: { $sum: 1 } } },
    ]),
    Section.aggregate([
      { $match: { course: { $in: courseIds } } },
      { $group: { _id: '$course', count: { $sum: 1 } } },
    ]),
    Lesson.aggregate([
      { $match: { course: { $in: courseIds } } },
      { $group: { _id: '$course', count: { $sum: 1 } } },
    ]),
  ]);

  const enrollMap = new Map(enrollmentsAgg.map((e) => [e._id.toString(), e.count]));
  const sectionMap = new Map(sectionsAgg.map((s) => [s._id.toString(), s.count]));
  const lessonMap = new Map(lessonsAgg.map((l) => [l._id.toString(), l.count]));

  return courses.map((course) => {
    const id = course._id.toString();
    return {
      ...course,
      enrollmentCount: enrollMap.get(id) || 0,
      sectionCount: sectionMap.get(id) || 0,
      lessonCount: lessonMap.get(id) || 0,
    };
  });
};

/**
 * Deletes a course and all dependent sections, lessons, quizzes, attempts, and enrollments.
 */
const cascadeDeleteCourse = async (courseId) => {
  const quizzes = await Quiz.find({ course: courseId }).select('_id');
  const quizIds = quizzes.map((q) => q._id);

  await Promise.all([
    QuizAttempt.deleteMany({ quiz: { $in: quizIds } }),
    Quiz.deleteMany({ course: courseId }),
    Lesson.deleteMany({ course: courseId }),
    Section.deleteMany({ course: courseId }),
    Enrollment.deleteMany({ course: courseId }),
    Course.findByIdAndDelete(courseId),
  ]);
};

module.exports = {
  verifyCourseOwnership,
  parseStringList,
  enrichCoursesWithStats,
  cascadeDeleteCourse,
};
