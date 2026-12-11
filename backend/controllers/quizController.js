const Quiz = require('../models/Quiz');
const QuizAttempt = require('../models/QuizAttempt');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const { verifyCourseOwnership } = require('../services/courseService');
const { requireEnrollment } = require('../services/enrollmentService');
const { sanitizeQuizForStudent, gradeAndSaveAttempt } = require('../services/quizService');

const validateQuestionsPayload = (questions) => {
  if (!Array.isArray(questions) || questions.length === 0) {
    throw new ApiError(422, 'Quiz must include at least one question.');
  }

  return questions.map((q, index) => {
    if (!q.questionText || !String(q.questionText).trim()) {
      throw new ApiError(422, `Question ${index + 1} text is required.`);
    }
    if (!Array.isArray(q.options) || q.options.length < 2 || q.options.length > 6) {
      throw new ApiError(422, `Question ${index + 1} must have 2 to 6 answer options.`);
    }
    const cleanOptions = q.options.map((opt) => String(opt).trim());
    if (cleanOptions.some((opt) => !opt)) {
      throw new ApiError(422, `Question ${index + 1} cannot have blank options.`);
    }
    const correctIndex = Number(q.correctAnswer);
    if (!Number.isInteger(correctIndex) || correctIndex < 0 || correctIndex >= cleanOptions.length) {
      throw new ApiError(422, `Question ${index + 1} has an invalid correctAnswer index.`);
    }

    return {
      questionText: String(q.questionText).trim(),
      options: cleanOptions,
      correctAnswer: correctIndex,
      marks: Math.max(1, Number(q.marks) || 1),
    };
  });
};

const createQuiz = asyncHandler(async (req, res) => {
  const course = await verifyCourseOwnership(req.params.courseId, req.user);
  const {
    title,
    description = '',
    section = null,
    duration = 15,
    passingPercentage = 60,
    maxAttempts = 3,
    questions,
  } = req.body;

  const validatedQuestions = validateQuestionsPayload(questions);

  const quiz = await Quiz.create({
    course: course._id,
    section: section || null,
    title: title.trim(),
    description: description.trim(),
    duration: Number(duration) || 15,
    passingPercentage: Number(passingPercentage) ?? 60,
    maxAttempts: Number(maxAttempts) || 3,
    questions: validatedQuestions,
  });

  res.status(201).json({
    success: true,
    message: 'Quiz created successfully.',
    data: { quiz },
  });
});

const getCourseQuizzes = asyncHandler(async (req, res) => {
  const quizzes = await Quiz.find({ course: req.params.courseId })
    .populate('section', 'title')
    .sort({ createdAt: -1 });

  if (req.user.role === 'STUDENT') {
    await requireEnrollment(req.user._id, req.params.courseId);

    const quizIds = quizzes.map((q) => q._id);
    const attempts = await QuizAttempt.find({
      student: req.user._id,
      quiz: { $in: quizIds },
    }).lean();

    const countMap = new Map();
    for (const att of attempts) {
      const key = att.quiz.toString();
      countMap.set(key, (countMap.get(key) || 0) + 1);
    }

    const sanitized = quizzes.map((q) => {
      const used = countMap.get(q._id.toString()) || 0;
      return {
        ...sanitizeQuizForStudent(q),
        attemptsUsed: used,
        attemptsRemaining: Math.max(0, q.maxAttempts - used),
      };
    });

    return res.status(200).json({
      success: true,
      data: { quizzes: sanitized },
    });
  }

  await verifyCourseOwnership(req.params.courseId, req.user);

  const quizIds = quizzes.map((q) => q._id);
  const attemptAgg = await QuizAttempt.aggregate([
    { $match: { quiz: { $in: quizIds } } },
    { $group: { _id: '$quiz', count: { $sum: 1 } } },
  ]);
  const attemptMap = new Map(attemptAgg.map((a) => [a._id.toString(), a.count]));

  const enriched = quizzes.map((q) => ({
    ...q.toObject(),
    attemptCount: attemptMap.get(q._id.toString()) || 0,
  }));

  res.status(200).json({
    success: true,
    data: { quizzes: enriched },
  });
});

const getQuizById = asyncHandler(async (req, res) => {
  const quiz = await Quiz.findById(req.params.id).populate('course', 'title instructor status');
  if (!quiz) {
    throw new ApiError(404, 'Quiz not found.');
  }

  if (req.user.role === 'STUDENT') {
    await requireEnrollment(req.user._id, quiz.course._id);
    const attemptsUsed = await QuizAttempt.countDocuments({
      student: req.user._id,
      quiz: quiz._id,
    });

    return res.status(200).json({
      success: true,
      data: {
        quiz: sanitizeQuizForStudent(quiz),
        attemptsUsed,
        attemptsRemaining: Math.max(0, quiz.maxAttempts - attemptsUsed),
      },
    });
  }

  await verifyCourseOwnership(quiz.course._id, req.user);

  res.status(200).json({
    success: true,
    data: { quiz },
  });
});

const updateQuiz = asyncHandler(async (req, res) => {
  const quiz = await Quiz.findById(req.params.id);
  if (!quiz) {
    throw new ApiError(404, 'Quiz not found.');
  }

  await verifyCourseOwnership(quiz.course, req.user);

  if (req.body.title !== undefined) quiz.title = req.body.title.trim();
  if (req.body.description !== undefined) quiz.description = req.body.description.trim();
  if (req.body.section !== undefined) quiz.section = req.body.section || null;
  if (req.body.duration !== undefined) quiz.duration = Number(req.body.duration);
  if (req.body.passingPercentage !== undefined) {
    quiz.passingPercentage = Number(req.body.passingPercentage);
  }
  if (req.body.maxAttempts !== undefined) quiz.maxAttempts = Number(req.body.maxAttempts);
  if (req.body.questions !== undefined) {
    quiz.questions = validateQuestionsPayload(req.body.questions);
  }

  await quiz.save();

  res.status(200).json({
    success: true,
    message: 'Quiz updated successfully.',
    data: { quiz },
  });
});

const deleteQuiz = asyncHandler(async (req, res) => {
  const quiz = await Quiz.findById(req.params.id);
  if (!quiz) {
    throw new ApiError(404, 'Quiz not found.');
  }

  await verifyCourseOwnership(quiz.course, req.user);

  await Promise.all([
    QuizAttempt.deleteMany({ quiz: quiz._id }),
    quiz.deleteOne(),
  ]);

  res.status(200).json({
    success: true,
    message: 'Quiz deleted successfully.',
  });
});

const submitQuiz = asyncHandler(async (req, res) => {
  const quiz = await Quiz.findById(req.params.id);
  if (!quiz) {
    throw new ApiError(404, 'Quiz not found.');
  }

  await requireEnrollment(req.user._id, quiz.course);

  const result = await gradeAndSaveAttempt(req.user._id, quiz._id, req.body.answers);

  res.status(201).json({
    success: true,
    message: result.attempt.passed
      ? 'Quiz submitted! Congratulations, you passed.'
      : 'Quiz submitted. Review your results below.',
    data: result,
  });
});

const getQuizResults = asyncHandler(async (req, res) => {
  const quiz = await Quiz.findById(req.params.id).populate('course', 'title instructor');
  if (!quiz) {
    throw new ApiError(404, 'Quiz not found.');
  }

  if (req.user.role === 'STUDENT') {
    await requireEnrollment(req.user._id, quiz.course._id);

    const attempts = await QuizAttempt.find({
      student: req.user._id,
      quiz: quiz._id,
    })
      .sort({ attemptNumber: -1 })
      .lean();

    const questionMap = new Map(quiz.questions.map((q) => [q._id.toString(), q]));

    const enrichedAttempts = attempts.map((attempt) => {
      const answerLookup = new Map(
        (attempt.answers || []).map((a) => [a.questionId.toString(), a.selectedOption])
      );
      const breakdown = quiz.questions.map((q) => {
        const selected = answerLookup.get(q._id.toString());
        return {
          questionId: q._id,
          questionText: q.questionText,
          options: q.options,
          selectedOption: selected !== undefined ? selected : null,
          correctAnswer: q.correctAnswer,
          isCorrect: selected !== undefined && selected === q.correctAnswer,
          marks: q.marks || 1,
        };
      });

      return {
        ...attempt,
        breakdown,
      };
    });

    return res.status(200).json({
      success: true,
      data: {
        quiz: {
          _id: quiz._id,
          title: quiz.title,
          course: quiz.course,
          passingPercentage: quiz.passingPercentage,
          maxAttempts: quiz.maxAttempts,
          questionCount: questionMap.size,
        },
        attempts: enrichedAttempts,
        attemptsRemaining: Math.max(0, quiz.maxAttempts - attempts.length),
      },
    });
  }

  await verifyCourseOwnership(quiz.course._id, req.user);

  const attempts = await QuizAttempt.find({ quiz: quiz._id })
    .populate('student', 'name email profileImage')
    .sort({ submittedAt: -1 })
    .lean();

  const totalAttempts = attempts.length;
  const passedAttempts = attempts.filter((a) => a.passed).length;
  const averagePercentage = totalAttempts
    ? Math.round(attempts.reduce((sum, a) => sum + a.percentage, 0) / totalAttempts)
    : 0;

  res.status(200).json({
    success: true,
    data: {
      quiz: {
        _id: quiz._id,
        title: quiz.title,
        passingPercentage: quiz.passingPercentage,
        maxAttempts: quiz.maxAttempts,
      },
      summary: {
        totalAttempts,
        passedAttempts,
        passRate: totalAttempts ? Math.round((passedAttempts / totalAttempts) * 100) : 0,
        averagePercentage,
      },
      attempts,
    },
  });
});

module.exports = {
  createQuiz,
  getCourseQuizzes,
  getQuizById,
  updateQuiz,
  deleteQuiz,
  submitQuiz,
  getQuizResults,
};
