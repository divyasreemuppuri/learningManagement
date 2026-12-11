const Course = require('../models/Course');
const Category = require('../models/Category');
const Section = require('../models/Section');
const Lesson = require('../models/Lesson');
const Enrollment = require('../models/Enrollment');
const Quiz = require('../models/Quiz');
const QuizAttempt = require('../models/QuizAttempt');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const { getUploadedFileUrl } = require('../middleware/uploadMiddleware');
const {
  verifyCourseOwnership,
  parseStringList,
  enrichCoursesWithStats,
  cascadeDeleteCourse,
} = require('../services/courseService');

const getCourses = asyncHandler(async (req, res) => {
  const {
    search = '',
    category,
    difficulty,
    sort = 'newest',
    status,
    instructor,
    page = 1,
    limit = 12,
  } = req.query;

  const pageNum = Math.max(1, parseInt(page, 10) || 1);
  const limitNum = Math.min(50, Math.max(1, parseInt(limit, 10) || 12));

  const query = {};

  if (req.user?.role === 'ADMIN' && status) {
    query.status = status.toUpperCase();
  } else if (req.user?.role === 'INSTRUCTOR' && instructor === 'me') {
    query.instructor = req.user._id;
    if (status) query.status = status.toUpperCase();
  } else {
    query.status = 'PUBLISHED';
  }

  if (category) {
    query.category = category;
  }
  if (difficulty) {
    query.difficulty = difficulty.toUpperCase();
  }
  if (instructor && instructor !== 'me') {
    query.instructor = instructor;
  }
  if (search.trim()) {
    const regex = new RegExp(search.trim(), 'i');
    query.$or = [{ title: regex }, { shortDescription: regex }];
  }

  const total = await Course.countDocuments(query);

  let courses;
  if (sort === 'popular') {
    const allMatched = await Course.find(query)
      .populate('category', 'name')
      .populate('instructor', 'name profileImage')
      .lean();
    const enrichedAll = await enrichCoursesWithStats(allMatched);
    enrichedAll.sort((a, b) => b.enrollmentCount - a.enrollmentCount || new Date(b.createdAt) - new Date(a.createdAt));
    const start = (pageNum - 1) * limitNum;
    courses = enrichedAll.slice(start, start + limitNum);
  } else {
    const sortOption = sort === 'oldest' ? { createdAt: 1 } : { createdAt: -1 };
    const docs = await Course.find(query)
      .populate('category', 'name')
      .populate('instructor', 'name profileImage')
      .sort(sortOption)
      .skip((pageNum - 1) * limitNum)
      .limit(limitNum)
      .lean();
    courses = await enrichCoursesWithStats(docs);
  }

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

const getCourseById = asyncHandler(async (req, res) => {
  const course = await Course.findById(req.params.id)
    .populate('category', 'name description')
    .populate('instructor', 'name email bio profileImage')
    .lean();

  if (!course) {
    throw new ApiError(404, 'Course not found.');
  }

  const isOwner = req.user && course.instructor?._id?.toString() === req.user._id.toString();
  const isAdmin = req.user?.role === 'ADMIN';

  if (course.status !== 'PUBLISHED' && !isOwner && !isAdmin) {
    throw new ApiError(403, 'This course is currently in draft mode and not publicly accessible.');
  }

  let enrollment = null;
  if (req.user?.role === 'STUDENT') {
    enrollment = await Enrollment.findOne({ student: req.user._id, course: course._id }).lean();
  }

  const canAccessContent = Boolean(isOwner || isAdmin || enrollment);

  const [sections, lessons, quizzes, enrollmentCount] = await Promise.all([
    Section.find({ course: course._id }).sort({ order: 1 }).lean(),
    Lesson.find({ course: course._id }).sort({ order: 1 }).lean(),
    Quiz.find({ course: course._id })
      .select('title description duration passingPercentage maxAttempts section questions._id')
      .lean(),
    Enrollment.countDocuments({ course: course._id }),
  ]);

  const lessonsBySection = new Map();
  for (const lesson of lessons) {
    const secId = lesson.section.toString();
    if (!lessonsBySection.has(secId)) lessonsBySection.set(secId, []);

    const lessonPayload = canAccessContent
      ? lesson
      : {
          _id: lesson._id,
          title: lesson.title,
          duration: lesson.duration,
          order: lesson.order,
          section: lesson.section,
          course: lesson.course,
          isLocked: true,
        };
    lessonsBySection.get(secId).push(lessonPayload);
  }

  const structuredSections = sections.map((sec) => ({
    ...sec,
    lessons: lessonsBySection.get(sec._id.toString()) || [],
  }));

  const quizSummaries = quizzes.map((q) => ({
    _id: q._id,
    title: q.title,
    description: q.description,
    duration: q.duration,
    passingPercentage: q.passingPercentage,
    maxAttempts: q.maxAttempts,
    section: q.section,
    questionCount: q.questions?.length || 0,
  }));

  res.status(200).json({
    success: true,
    data: {
      course: {
        ...course,
        enrollmentCount,
        sectionCount: sections.length,
        lessonCount: lessons.length,
      },
      sections: structuredSections,
      quizzes: quizSummaries,
      isEnrolled: Boolean(enrollment),
      enrollment,
    },
  });
});

const createCourse = asyncHandler(async (req, res) => {
  const {
    title,
    shortDescription,
    description,
    category,
    difficulty = 'BEGINNER',
    learningObjectives,
    prerequisites,
    estimatedDuration,
    status = 'DRAFT',
  } = req.body;

  const categoryExists = await Category.findById(category);
  if (!categoryExists) {
    throw new ApiError(404, 'Selected category does not exist.');
  }

  const thumbnail = req.file ? getUploadedFileUrl(req.file, 'thumbnails') : req.body.thumbnail || '';
  const normalizedStatus = status === 'PUBLISHED' ? 'PUBLISHED' : 'DRAFT';

  const course = await Course.create({
    title: title.trim(),
    shortDescription: shortDescription.trim(),
    description: description.trim(),
    thumbnail,
    category,
    difficulty: difficulty.toUpperCase(),
    instructor: req.user._id,
    learningObjectives: parseStringList(learningObjectives),
    prerequisites: parseStringList(prerequisites),
    estimatedDuration: estimatedDuration.trim(),
    status: normalizedStatus,
    publishedAt: normalizedStatus === 'PUBLISHED' ? new Date() : null,
  });

  const populated = await Course.findById(course._id)
    .populate('category', 'name')
    .populate('instructor', 'name email profileImage');

  res.status(201).json({
    success: true,
    message: 'Course created successfully.',
    data: { course: populated },
  });
});

const updateCourse = asyncHandler(async (req, res) => {
  const course = await verifyCourseOwnership(req.params.id, req.user);

  const {
    title,
    shortDescription,
    description,
    category,
    difficulty,
    learningObjectives,
    prerequisites,
    estimatedDuration,
    status,
  } = req.body;

  if (category !== undefined) {
    const categoryExists = await Category.findById(category);
    if (!categoryExists) {
      throw new ApiError(404, 'Selected category does not exist.');
    }
    course.category = category;
  }

  if (title !== undefined) course.title = title.trim();
  if (shortDescription !== undefined) course.shortDescription = shortDescription.trim();
  if (description !== undefined) course.description = description.trim();
  if (difficulty !== undefined) course.difficulty = difficulty.toUpperCase();
  if (learningObjectives !== undefined) course.learningObjectives = parseStringList(learningObjectives);
  if (prerequisites !== undefined) course.prerequisites = parseStringList(prerequisites);
  if (estimatedDuration !== undefined) course.estimatedDuration = estimatedDuration.trim();

  if (req.file) {
    course.thumbnail = getUploadedFileUrl(req.file, 'thumbnails');
  } else if (req.body.thumbnail !== undefined) {
    course.thumbnail = req.body.thumbnail;
  }

  if (status !== undefined && ['DRAFT', 'PUBLISHED'].includes(status.toUpperCase())) {
    const nextStatus = status.toUpperCase();
    if (nextStatus === 'PUBLISHED' && course.status !== 'PUBLISHED') {
      course.publishedAt = new Date();
    }
    course.status = nextStatus;
  }

  await course.save();

  const populated = await Course.findById(course._id)
    .populate('category', 'name')
    .populate('instructor', 'name email profileImage');

  res.status(200).json({
    success: true,
    message: 'Course updated successfully.',
    data: { course: populated },
  });
});

const deleteCourse = asyncHandler(async (req, res) => {
  const course = await verifyCourseOwnership(req.params.id, req.user);

  const enrollmentCount = await Enrollment.countDocuments({ course: course._id });
  if (enrollmentCount > 0 && req.user.role !== 'ADMIN') {
    throw new ApiError(
      409,
      'Cannot delete a course that already has enrolled students. Please unpublish it instead.'
    );
  }

  await cascadeDeleteCourse(course._id);

  res.status(200).json({
    success: true,
    message: 'Course deleted successfully.',
  });
});

const togglePublishCourse = asyncHandler(async (req, res) => {
  const course = await verifyCourseOwnership(req.params.id, req.user);

  const requestedStatus = req.body.status?.toUpperCase();
  if (requestedStatus && ['DRAFT', 'PUBLISHED'].includes(requestedStatus)) {
    course.status = requestedStatus;
  } else {
    course.status = course.status === 'PUBLISHED' ? 'DRAFT' : 'PUBLISHED';
  }

  if (course.status === 'PUBLISHED' && !course.publishedAt) {
    course.publishedAt = new Date();
  }

  await course.save();

  res.status(200).json({
    success: true,
    message: `Course ${course.status === 'PUBLISHED' ? 'published' : 'unpublished'} successfully.`,
    data: { course },
  });
});

const getCourseStudents = asyncHandler(async (req, res) => {
  const course = await verifyCourseOwnership(req.params.courseId, req.user);

  const [enrollments, quizzes] = await Promise.all([
    Enrollment.find({ course: course._id })
      .populate('student', 'name email profileImage status')
      .sort({ enrolledAt: -1 })
      .lean(),
    Quiz.find({ course: course._id }).select('_id title').lean(),
  ]);

  const quizIds = quizzes.map((q) => q._id);
  const attempts = quizIds.length
    ? await QuizAttempt.find({ quiz: { $in: quizIds } }).sort({ submittedAt: -1 }).lean()
    : [];

  const attemptsByStudent = new Map();
  for (const attempt of attempts) {
    const key = attempt.student.toString();
    if (!attemptsByStudent.has(key)) attemptsByStudent.set(key, []);
    attemptsByStudent.get(key).push(attempt);
  }

  const students = enrollments.map((enr) => {
    const studentAttempts = attemptsByStudent.get(enr.student?._id?.toString()) || [];
    const avgQuizPercentage = studentAttempts.length
      ? Math.round(
          studentAttempts.reduce((sum, a) => sum + a.percentage, 0) / studentAttempts.length
        )
      : null;

    return {
      enrollmentId: enr._id,
      student: enr.student,
      enrolledAt: enr.enrolledAt,
      status: enr.status,
      progressPercentage: enr.progressPercentage,
      completedLessonsCount: enr.completedLessons?.length || 0,
      quizAttemptsCount: studentAttempts.length,
      averageQuizScore: avgQuizPercentage,
    };
  });

  res.status(200).json({
    success: true,
    data: {
      courseTitle: course.title,
      students,
    },
  });
});

module.exports = {
  getCourses,
  getCourseById,
  createCourse,
  updateCourse,
  deleteCourse,
  togglePublishCourse,
  getCourseStudents,
};
