const Quiz = require('../models/Quiz');
const QuizAttempt = require('../models/QuizAttempt');
const ApiError = require('../utils/ApiError');

/**
 * Removes correctAnswer from quiz questions before sending to students prior to submission.
 */
const sanitizeQuizForStudent = (quizDoc) => {
  const quiz = quizDoc.toObject ? quizDoc.toObject() : { ...quizDoc };
  quiz.questions = (quiz.questions || []).map((q) => ({
    _id: q._id,
    questionText: q.questionText,
    options: q.options,
    marks: q.marks,
  }));
  return quiz;
};

/**
 * Grades a student's quiz submission on the backend and persists a QuizAttempt record.
 */
const gradeAndSaveAttempt = async (studentId, quizId, submittedAnswers) => {
  const quiz = await Quiz.findById(quizId);
  if (!quiz) {
    throw new ApiError(404, 'Quiz not found.');
  }

  if (!Array.isArray(submittedAnswers) || submittedAnswers.length === 0) {
    throw new ApiError(400, 'Quiz submission must contain at least one answer.');
  }

  const previousAttempts = await QuizAttempt.countDocuments({
    student: studentId,
    quiz: quiz._id,
  });

  if (previousAttempts >= quiz.maxAttempts) {
    throw new ApiError(403, `Maximum attempts (${quiz.maxAttempts}) reached for this quiz.`);
  }

  const questionMap = new Map(quiz.questions.map((q) => [q._id.toString(), q]));
  const normalizedAnswers = [];
  const seenQuestions = new Set();

  for (const ans of submittedAnswers) {
    if (!ans || !ans.questionId || ans.selectedOption === undefined || ans.selectedOption === null) {
      throw new ApiError(422, 'Each answer must include questionId and selectedOption.');
    }

    const qId = String(ans.questionId);
    const question = questionMap.get(qId);
    if (!question) {
      throw new ApiError(400, `Question ${qId} does not belong to this quiz.`);
    }

    if (seenQuestions.has(qId)) {
      throw new ApiError(400, 'Duplicate answers for the same question are not allowed.');
    }
    seenQuestions.add(qId);

    const selectedOption = Number(ans.selectedOption);
    if (
      !Number.isInteger(selectedOption) ||
      selectedOption < 0 ||
      selectedOption >= question.options.length
    ) {
      throw new ApiError(422, 'Selected option index is out of valid range.');
    }

    normalizedAnswers.push({
      questionId: question._id,
      selectedOption,
    });
  }

  const answerLookup = new Map(
    normalizedAnswers.map((a) => [a.questionId.toString(), a.selectedOption])
  );

  let score = 0;
  let totalMarks = 0;

  const breakdown = quiz.questions.map((question) => {
    const qMarks = question.marks || 1;
    totalMarks += qMarks;
    const selectedOption = answerLookup.get(question._id.toString());
    const isCorrect = selectedOption !== undefined && selectedOption === question.correctAnswer;
    if (isCorrect) {
      score += qMarks;
    }

    return {
      questionId: question._id,
      questionText: question.questionText,
      options: question.options,
      selectedOption: selectedOption !== undefined ? selectedOption : null,
      correctAnswer: question.correctAnswer,
      isCorrect,
      marks: qMarks,
      earnedMarks: isCorrect ? qMarks : 0,
    };
  });

  const percentage = totalMarks > 0 ? Math.round((score / totalMarks) * 100) : 0;
  const passed = percentage >= quiz.passingPercentage;

  const attempt = await QuizAttempt.create({
    student: studentId,
    quiz: quiz._id,
    answers: normalizedAnswers,
    score,
    totalMarks,
    percentage,
    passed,
    attemptNumber: previousAttempts + 1,
  });

  return {
    attempt,
    breakdown,
    passingPercentage: quiz.passingPercentage,
    attemptsRemaining: Math.max(0, quiz.maxAttempts - attempt.attemptNumber),
  };
};

module.exports = {
  sanitizeQuizForStudent,
  gradeAndSaveAttempt,
};
