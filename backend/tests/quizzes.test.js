const request = require('supertest');
const app = require('../app');
const Enrollment = require('../models/Enrollment');
const {
  createUserWithToken,
  createCategory,
  createPublishedCourseWithContent,
  createSampleQuiz,
} = require('./helpers');

describe('Quizzes & Assessment Grading API', () => {
  test('hides correct answers before submission, calculates score, and enforces max attempts', async () => {
    const { user: instructor, token: instructorToken } = await createUserWithToken({
      role: 'INSTRUCTOR',
    });
    const { user: student, token: studentToken } = await createUserWithToken({ role: 'STUDENT' });
    const { token: unenrolledToken } = await createUserWithToken({ role: 'STUDENT' });
    const category = await createCategory('Backend');
    const { course } = await createPublishedCourseWithContent(instructor._id, category._id);

    // Create quiz via API
    const createQuizRes = await request(app)
      .post(`/api/courses/${course._id}/quizzes`)
      .set('Authorization', `Bearer ${instructorToken}`)
      .send({
        title: 'API Fundamentals Quiz',
        duration: 15,
        passingPercentage: 50,
        maxAttempts: 2,
        questions: [
          {
            questionText: 'What is HTTP 201?',
            options: ['Created', 'Not Found', 'Forbidden'],
            correctAnswer: 0,
            marks: 2,
          },
          {
            questionText: 'Which DB is used in MERN?',
            options: ['PostgreSQL', 'MongoDB', 'MySQL'],
            correctAnswer: 1,
            marks: 2,
          },
        ],
      });
    expect(createQuizRes.statusCode).toBe(201);
    const quiz = createQuizRes.body.data.quiz;

    // Unenrolled student is blocked from reading or submitting
    const unenrolledGet = await request(app)
      .get(`/api/quizzes/${quiz._id}`)
      .set('Authorization', `Bearer ${unenrolledToken}`);
    expect(unenrolledGet.statusCode).toBe(403);

    // Enroll student
    await Enrollment.create({ student: student._id, course: course._id });

    // Enrolled student reads quiz -> correctAnswer must NOT be exposed
    const studentGet = await request(app)
      .get(`/api/quizzes/${quiz._id}`)
      .set('Authorization', `Bearer ${studentToken}`);
    expect(studentGet.statusCode).toBe(200);
    studentGet.body.data.quiz.questions.forEach((q) => {
      expect(q.correctAnswer).toBeUndefined();
    });

    // Empty submission rejected
    const emptySubmit = await request(app)
      .post(`/api/quizzes/${quiz._id}/submit`)
      .set('Authorization', `Bearer ${studentToken}`)
      .send({ answers: [] });
    expect(emptySubmit.statusCode).toBe(422);

    // Attempt 1: 1 correct (2 marks) + 1 wrong (0 marks) => 50%, passed
    const submit1 = await request(app)
      .post(`/api/quizzes/${quiz._id}/submit`)
      .set('Authorization', `Bearer ${studentToken}`)
      .send({
        answers: [
          { questionId: quiz.questions[0]._id, selectedOption: 0 },
          { questionId: quiz.questions[1]._id, selectedOption: 0 },
        ],
      });
    expect(submit1.statusCode).toBe(201);
    expect(submit1.body.data.attempt.score).toBe(2);
    expect(submit1.body.data.attempt.totalMarks).toBe(4);
    expect(submit1.body.data.attempt.percentage).toBe(50);
    expect(submit1.body.data.attempt.passed).toBe(true);
    expect(submit1.body.data.attemptsRemaining).toBe(1);

    // Attempt 2: both correct => 100%
    const submit2 = await request(app)
      .post(`/api/quizzes/${quiz._id}/submit`)
      .set('Authorization', `Bearer ${studentToken}`)
      .send({
        answers: [
          { questionId: quiz.questions[0]._id, selectedOption: 0 },
          { questionId: quiz.questions[1]._id, selectedOption: 1 },
        ],
      });
    expect(submit2.statusCode).toBe(201);
    expect(submit2.body.data.attempt.percentage).toBe(100);
    expect(submit2.body.data.attemptsRemaining).toBe(0);

    // Attempt 3: exceeds maxAttempts (2) -> 403
    const submit3 = await request(app)
      .post(`/api/quizzes/${quiz._id}/submit`)
      .set('Authorization', `Bearer ${studentToken}`)
      .send({
        answers: [{ questionId: quiz.questions[0]._id, selectedOption: 0 }],
      });
    expect(submit3.statusCode).toBe(403);

    // Results history for student and instructor
    const studentResults = await request(app)
      .get(`/api/quizzes/${quiz._id}/results`)
      .set('Authorization', `Bearer ${studentToken}`);
    expect(studentResults.statusCode).toBe(200);
    expect(studentResults.body.data.attempts.length).toBe(2);

    const instructorResults = await request(app)
      .get(`/api/quizzes/${quiz._id}/results`)
      .set('Authorization', `Bearer ${instructorToken}`);
    expect(instructorResults.statusCode).toBe(200);
    expect(instructorResults.body.data.summary.totalAttempts).toBe(2);
  });

  test('createSampleQuiz helper creates valid quiz for admin/instructor inspection', async () => {
    const { user: instructor, token } = await createUserWithToken({ role: 'INSTRUCTOR' });
    const category = await createCategory('Testing');
    const { course } = await createPublishedCourseWithContent(instructor._id, category._id);
    const quiz = await createSampleQuiz(course._id);

    const res = await request(app)
      .get(`/api/quizzes/${quiz._id}`)
      .set('Authorization', `Bearer ${token}`);
    expect(res.statusCode).toBe(200);
    expect(res.body.data.quiz.questions[0].correctAnswer).toBe(0);
  });
});
