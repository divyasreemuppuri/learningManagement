const User = require('../models/User');
const Course = require('../models/Course');
const Category = require('../models/Category');
const Enrollment = require('../models/Enrollment');
const Quiz = require('../models/Quiz');
const QuizAttempt = require('../models/QuizAttempt');
const Announcement = require('../models/Announcement');
const asyncHandler = require('../utils/asyncHandler');
const { enrichCoursesWithStats } = require('../services/courseService');

const MONTH_NAMES = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

const buildAdminDashboardData = async () => {
  const [
    totalStudents,
    totalInstructors,
    pendingInstructors,
    totalCourses,
    activeCourses,
    totalEnrollments,
    recentRegistrations,
    recentCourseActivity,
    recentAnnouncements,
    categoryAgg,
    monthlyAgg,
  ] = await Promise.all([
    User.countDocuments({ role: 'STUDENT' }),
    User.countDocuments({ role: 'INSTRUCTOR' }),
    User.countDocuments({ role: 'INSTRUCTOR', status: 'PENDING' }),
    Course.countDocuments(),
    Course.countDocuments({ status: 'PUBLISHED' }),
    Enrollment.countDocuments(),
    User.find().select('-password').sort({ createdAt: -1 }).limit(5).lean(),
    Course.find()
      .populate('instructor', 'name')
      .populate('category', 'name')
      .sort({ updatedAt: -1 })
      .limit(5)
      .lean(),
    Announcement.find().populate('createdBy', 'name').sort({ createdAt: -1 }).limit(5).lean(),
    Enrollment.aggregate([
      {
        $lookup: {
          from: 'courses',
          localField: 'course',
          foreignField: '_id',
          as: 'courseDoc',
        },
      },
      { $unwind: '$courseDoc' },
      {
        $lookup: {
          from: 'categories',
          localField: 'courseDoc.category',
          foreignField: '_id',
          as: 'categoryDoc',
        },
      },
      { $unwind: { path: '$categoryDoc', preserveNullAndEmptyArrays: true } },
      {
        $group: {
          _id: '$categoryDoc.name',
          enrollments: { $sum: 1 },
        },
      },
      { $sort: { enrollments: -1 } },
    ]),
    Enrollment.aggregate([
      {
        $group: {
          _id: {
            year: { $year: '$enrolledAt' },
            month: { $month: '$enrolledAt' },
          },
          enrollments: { $sum: 1 },
        },
      },
      { $sort: { '_id.year': 1, '_id.month': 1 } },
    ]),
  ]);

  // Build trailing 6-month series for enrollment statistics chart
  const monthLookup = new Map(
    monthlyAgg.map((m) => [`${m._id.year}-${m._id.month}`, m.enrollments])
  );
  const now = new Date();
  const enrollmentTrends = [];
  for (let i = 5; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const key = `${d.getFullYear()}-${d.getMonth() + 1}`;
    enrollmentTrends.push({
      month: `${MONTH_NAMES[d.getMonth()]} ${d.getFullYear()}`,
      enrollments: monthLookup.get(key) || 0,
    });
  }

  const categoryDistribution = categoryAgg.map((item) => ({
    name: item._id || 'Uncategorized',
    enrollments: item.enrollments,
  }));

  return {
    stats: {
      totalStudents,
      totalInstructors,
      totalCourses,
      activeCourses,
      totalEnrollments,
      pendingInstructors,
    },
    recentRegistrations,
    recentCourseActivity,
    recentAnnouncements,
    enrollmentTrends,
    categoryDistribution,
  };
};

const getAdminDashboard = asyncHandler(async (req, res) => {
  const data = await buildAdminDashboardData();
  res.status(200).json({
    success: true,
    data,
  });
});

const getInstructorDashboard = asyncHandler(async (req, res) => {
  const courses = await Course.find({ instructor: req.user._id })
    .populate('category', 'name')
    .sort({ createdAt: -1 })
    .lean();

  const enrichedCourses = await enrichCoursesWithStats(courses);
  const courseIds = courses.map((c) => c._id);

  const [enrollments, quizzes, announcements] = await Promise.all([
    courseIds.length
      ? Enrollment.find({ course: { $in: courseIds } })
          .populate('student', 'name email profileImage')
          .populate('course', 'title')
          .sort({ enrolledAt: -1 })
          .lean()
      : [],
    courseIds.length ? Quiz.find({ course: { $in: courseIds } }).lean() : [],
    Announcement.find({ targetAudience: { $in: ['ALL', 'INSTRUCTORS'] } })
      .populate('createdBy', 'name')
      .sort({ createdAt: -1 })
      .limit(5)
      .lean(),
  ]);

  const quizIds = quizzes.map((q) => q._id);
  const attempts = quizIds.length
    ? await QuizAttempt.find({ quiz: { $in: quizIds } }).lean()
    : [];

  // Count assessments across courses where enrolled students have not yet attempted a quiz
  const attemptsSet = new Set(
    attempts.map((a) => `${a.student.toString()}:${a.quiz.toString()}`)
  );
  let pendingAssessments = 0;
  for (const enr of enrollments) {
    const courseQuizzes = quizzes.filter((q) => q.course.toString() === enr.course._id.toString());
    for (const q of courseQuizzes) {
      if (!attemptsSet.has(`${enr.student._id.toString()}:${q._id.toString()}`)) {
        pendingAssessments += 1;
      }
    }
  }

  const coursePerformance = enrichedCourses.map((course) => {
    const courseEnr = enrollments.filter((e) => e.course._id.toString() === course._id.toString());
    const avgProgress = courseEnr.length
      ? Math.round(courseEnr.reduce((sum, e) => sum + e.progressPercentage, 0) / courseEnr.length)
      : 0;
    const courseQuizzes = quizzes.filter((q) => q.course.toString() === course._id.toString());
    return {
      _id: course._id,
      title: course.title,
      status: course.status,
      category: course.category?.name || 'General',
      enrollmentCount: course.enrollmentCount,
      lessonCount: course.lessonCount,
      quizCount: courseQuizzes.length,
      averageProgress: avgProgress,
    };
  });

  res.status(200).json({
    success: true,
    data: {
      stats: {
        totalCourses: courses.length,
        publishedCourses: courses.filter((c) => c.status === 'PUBLISHED').length,
        totalEnrolledStudents: enrollments.length,
        pendingAssessments,
        totalQuizzes: quizzes.length,
      },
      recentEnrollments: enrollments.slice(0, 8),
      coursePerformance,
      announcements,
    },
  });
});

const getStudentDashboard = asyncHandler(async (req, res) => {
  const [enrollments, attempts, announcements] = await Promise.all([
    Enrollment.find({ student: req.user._id })
      .populate({
        path: 'course',
        populate: [
          { path: 'category', select: 'name' },
          { path: 'instructor', select: 'name profileImage' },
        ],
      })
      .populate('lastAccessedLesson', 'title order')
      .sort({ updatedAt: -1 })
      .lean(),
    QuizAttempt.find({ student: req.user._id }).populate('quiz', 'title course passingPercentage').lean(),
    Announcement.find({ targetAudience: { $in: ['ALL', 'STUDENTS'] } })
      .populate('createdBy', 'name')
      .sort({ createdAt: -1 })
      .limit(5)
      .lean(),
  ]);

  const validEnrollments = enrollments.filter((e) => e.course);
  const totalEnrolled = validEnrollments.length;
  const completedCourses = validEnrollments.filter((e) => e.status === 'COMPLETED').length;
  const inProgressCourses = validEnrollments.filter((e) => e.status !== 'COMPLETED').length;
  const overallProgress = totalEnrolled
    ? Math.round(validEnrollments.reduce((sum, e) => sum + e.progressPercentage, 0) / totalEnrolled)
    : 0;

  const enrolledCourseIds = validEnrollments.map((e) => e.course._id);
  const courseQuizzes = enrolledCourseIds.length
    ? await Quiz.find({ course: { $in: enrolledCourseIds } })
        .populate('course', 'title')
        .select('title course duration maxAttempts passingPercentage')
        .lean()
    : [];

  const attemptCountByQuiz = new Map();
  const passedQuizzesSet = new Set();
  for (const att of attempts) {
    if (!att.quiz) continue;
    const qId = att.quiz._id.toString();
    attemptCountByQuiz.set(qId, (attemptCountByQuiz.get(qId) || 0) + 1);
    if (att.passed) passedQuizzesSet.add(qId);
  }

  const upcomingActivities = [];
  for (const enr of validEnrollments) {
    if (enr.status !== 'COMPLETED') {
      upcomingActivities.push({
        type: 'COURSE_CONTINUE',
        title: `Continue: ${enr.course.title}`,
        subtitle: `${enr.progressPercentage}% completed`,
        courseId: enr.course._id,
        link: `/student/learn/${enr.course._id}`,
      });
    }
  }

  for (const quiz of courseQuizzes) {
    const used = attemptCountByQuiz.get(quiz._id.toString()) || 0;
    const isPassed = passedQuizzesSet.has(quiz._id.toString());
    if (!isPassed && used < quiz.maxAttempts) {
      upcomingActivities.push({
        type: 'QUIZ_PENDING',
        title: `Quiz: ${quiz.title}`,
        subtitle: `${quiz.course?.title || 'Course'} • ${quiz.maxAttempts - used} attempt(s) left`,
        quizId: quiz._id,
        courseId: quiz.course?._id,
        link: `/student/quizzes/${quiz._id}`,
      });
    }
  }

  res.status(200).json({
    success: true,
    data: {
      stats: {
        totalEnrolled,
        completedCourses,
        inProgressCourses,
        overallProgress,
        quizzesPassed: passedQuizzesSet.size,
      },
      recentCourses: validEnrollments.slice(0, 4),
      upcomingActivities: upcomingActivities.slice(0, 6),
      announcements,
    },
  });
});

const getPublicStats = asyncHandler(async (req, res) => {
  const [totalCourses, totalStudents, totalInstructors, totalCategories, totalEnrollments] =
    await Promise.all([
      Course.countDocuments({ status: 'PUBLISHED' }),
      User.countDocuments({ role: 'STUDENT', status: 'ACTIVE' }),
      User.countDocuments({ role: 'INSTRUCTOR', status: 'ACTIVE' }),
      Category.countDocuments(),
      Enrollment.countDocuments(),
    ]);

  res.status(200).json({
    success: true,
    data: {
      totalCourses,
      totalStudents,
      totalInstructors,
      totalCategories,
      totalEnrollments,
    },
  });
});

module.exports = {
  buildAdminDashboardData,
  getAdminDashboard,
  getInstructorDashboard,
  getStudentDashboard,
  getPublicStats,
};
