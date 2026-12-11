const Course = require('../models/Course');
const Section = require('../models/Section');
const Lesson = require('../models/Lesson');
const Enrollment = require('../models/Enrollment');
const Quiz = require('../models/Quiz');
const QuizAttempt = require('../models/QuizAttempt');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const { enrollStudent, requireEnrollment } = require('../services/enrollmentService');

const enrollInCourse = asyncHandler(async (req, res) => {
  const enrollment = await enrollStudent(req.user._id, req.params.courseId);

  res.status(201).json({
    success: true,
    message: 'Enrolled in course successfully.',
    data: { enrollment },
  });
});

const getMyEnrollments = asyncHandler(async (req, res) => {
  const enrollments = await Enrollment.find({ student: req.user._id })
    .populate({
      path: 'course',
      populate: [
        { path: 'category', select: 'name' },
        { path: 'instructor', select: 'name profileImage' },
      ],
    })
    .populate('lastAccessedLesson', 'title order')
    .sort({ updatedAt: -1 })
    .lean();

  res.status(200).json({
    success: true,
    data: { enrollments },
  });
});

const getCourseProgress = asyncHandler(async (req, res) => {
  const course = await Course.findById(req.params.courseId)
    .populate('category', 'name')
    .populate('instructor', 'name bio profileImage')
    .lean();

  if (!course) {
    throw new ApiError(404, 'Course not found.');
  }

  const enrollment = await requireEnrollment(req.user._id, course._id);

  const [sections, lessons, quizzes, attempts] = await Promise.all([
    Section.find({ course: course._id }).sort({ order: 1 }).lean(),
    Lesson.find({ course: course._id }).sort({ order: 1 }).lean(),
    Quiz.find({ course: course._id })
      .select('title description duration passingPercentage maxAttempts section questions._id')
      .lean(),
    QuizAttempt.find({ student: req.user._id }).lean(),
  ]);

  const completedSet = new Set((enrollment.completedLessons || []).map((id) => id.toString()));
  const lessonsBySection = new Map();

  for (const lesson of lessons) {
    const secId = lesson.section.toString();
    if (!lessonsBySection.has(secId)) lessonsBySection.set(secId, []);
    lessonsBySection.get(secId).push({
      ...lesson,
      isCompleted: completedSet.has(lesson._id.toString()),
    });
  }

  const structuredSections = sections.map((sec) => ({
    ...sec,
    lessons: lessonsBySection.get(sec._id.toString()) || [],
  }));

  const attemptsByQuiz = new Map();
  for (const att of attempts) {
    const qId = att.quiz.toString();
    attemptsByQuiz.set(qId, (attemptsByQuiz.get(qId) || 0) + 1);
  }

  const quizSummaries = quizzes.map((q) => {
    const used = attemptsByQuiz.get(q._id.toString()) || 0;
    return {
      _id: q._id,
      title: q.title,
      description: q.description,
      duration: q.duration,
      passingPercentage: q.passingPercentage,
      maxAttempts: q.maxAttempts,
      section: q.section,
      questionCount: q.questions?.length || 0,
      attemptsUsed: used,
      attemptsRemaining: Math.max(0, q.maxAttempts - used),
    };
  });

  res.status(200).json({
    success: true,
    data: {
      course,
      enrollment,
      sections: structuredSections,
      quizzes: quizSummaries,
      totalLessons: lessons.length,
      completedCount: enrollment.completedLessons.length,
    },
  });
});

const updateLastAccessedLesson = asyncHandler(async (req, res) => {
  const { lessonId } = req.body;
  const enrollment = await requireEnrollment(req.user._id, req.params.courseId);

  const lesson = await Lesson.findOne({ _id: lessonId, course: req.params.courseId });
  if (!lesson) {
    throw new ApiError(404, 'Lesson not found in this course.');
  }

  enrollment.lastAccessedLesson = lesson._id;
  await enrollment.save();

  res.status(200).json({
    success: true,
    data: { enrollment },
  });
});

module.exports = {
  enrollInCourse,
  getMyEnrollments,
  getCourseProgress,
  updateLastAccessedLesson,
};
