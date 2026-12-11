const request = require('supertest');
const app = require('../app');
const { createUserWithToken } = require('./helpers');

describe('End-to-End Acceptance Workflows (1–5)', () => {
  test('Workflows 1–5: Admin approves instructor -> Instructor authors course/section/lesson/quiz -> Student enrolls, completes lesson, passes quiz, views results', async () => {
    // 1. Seed Admin in test DB
    const { token: adminToken } = await createUserWithToken({
      email: 'admin.e2e@learnhub.dev',
      role: 'ADMIN',
      status: 'ACTIVE',
    });

    // 2. Admin creates a category
    const catRes = await request(app)
      .post('/api/admin/categories')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ name: 'Full-Stack Engineering', description: 'MERN projects' });
    expect(catRes.statusCode).toBe(201);
    const categoryId = catRes.body.data.category._id;

    // 3. Instructor registers (starts PENDING)
    const instReg = await request(app).post('/api/auth/register').send({
      name: 'Dr. Jordan Instructor',
      email: 'instructor.e2e@learnhub.dev',
      password: 'Password123',
      confirmPassword: 'Password123',
      role: 'INSTRUCTOR',
    });
    expect(instReg.statusCode).toBe(201);
    expect(instReg.body.data.user.status).toBe('PENDING');
    const instructorId = instReg.body.data.user._id;

    // Pending instructor cannot log in yet
    const blockedInstLogin = await request(app).post('/api/auth/login').send({
      email: 'instructor.e2e@learnhub.dev',
      password: 'Password123',
    });
    expect(blockedInstLogin.statusCode).toBe(403);

    // 4. Admin approves instructor & publishes announcement
    const approveRes = await request(app)
      .patch(`/api/admin/instructors/${instructorId}/approval`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ decision: 'APPROVE' });
    expect(approveRes.statusCode).toBe(200);

    const annRes = await request(app)
      .post('/api/admin/announcements')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        title: 'New Track Live',
        message: 'Check out Full-Stack Engineering!',
        targetAudience: 'ALL',
      });
    expect(annRes.statusCode).toBe(201);

    // 5. Instructor logs in, creates & publishes course, adds section, lesson, and quiz
    const instLogin = await request(app).post('/api/auth/login').send({
      email: 'instructor.e2e@learnhub.dev',
      password: 'Password123',
    });
    expect(instLogin.statusCode).toBe(200);
    const instToken = instLogin.body.data.token;

    const courseRes = await request(app)
      .post('/api/courses')
      .set('Authorization', `Bearer ${instToken}`)
      .send({
        title: 'Production MERN Bootcamp',
        shortDescription: 'End-to-end full-stack project course',
        description: 'Build, test, and deploy MERN apps.',
        category: categoryId,
        difficulty: 'INTERMEDIATE',
        estimatedDuration: '10 hours',
        status: 'PUBLISHED',
      });
    expect(courseRes.statusCode).toBe(201);
    const courseId = courseRes.body.data.course._id;

    const secRes = await request(app)
      .post(`/api/courses/${courseId}/sections`)
      .set('Authorization', `Bearer ${instToken}`)
      .send({ title: 'API Foundations', order: 1 });
    expect(secRes.statusCode).toBe(201);
    const sectionId = secRes.body.data.section._id;

    const lessonRes = await request(app)
      .post(`/api/sections/${sectionId}/lessons`)
      .set('Authorization', `Bearer ${instToken}`)
      .send({
        title: 'Express Error Handling',
        content: 'Centralize error handling with ApiError and asyncHandler.',
        duration: 20,
        order: 1,
      });
    expect(lessonRes.statusCode).toBe(201);
    const lessonId = lessonRes.body.data.lesson._id;

    const quizRes = await request(app)
      .post(`/api/courses/${courseId}/quizzes`)
      .set('Authorization', `Bearer ${instToken}`)
      .send({
        title: 'Foundations Checkpoint',
        duration: 10,
        passingPercentage: 100,
        maxAttempts: 2,
        questions: [
          {
            questionText: 'What status code indicates a duplicate resource conflict?',
            options: ['200', '409', '500'],
            correctAnswer: 1,
            marks: 5,
          },
        ],
      });
    expect(quizRes.statusCode).toBe(201);
    const quiz = quizRes.body.data.quiz;

    // 6. Student registers, browses published courses, enrolls, completes lesson, submits quiz
    const stuReg = await request(app).post('/api/auth/register').send({
      name: 'Taylor Student',
      email: 'student.e2e@learnhub.dev',
      password: 'Password123',
      confirmPassword: 'Password123',
      role: 'STUDENT',
    });
    expect(stuReg.statusCode).toBe(201);
    const studentToken = stuReg.body.data.token;

    const browseRes = await request(app).get('/api/courses?search=Bootcamp');
    expect(browseRes.statusCode).toBe(200);
    expect(browseRes.body.data.courses.length).toBe(1);

    const enrollRes = await request(app)
      .post(`/api/enrollments/${courseId}`)
      .set('Authorization', `Bearer ${studentToken}`);
    expect(enrollRes.statusCode).toBe(201);

    const openLesson = await request(app)
      .get(`/api/lessons/${lessonId}`)
      .set('Authorization', `Bearer ${studentToken}`);
    expect(openLesson.statusCode).toBe(200);

    const completeLesson = await request(app)
      .patch(`/api/lessons/${lessonId}/complete`)
      .set('Authorization', `Bearer ${studentToken}`)
      .send({ completed: true });
    expect(completeLesson.statusCode).toBe(200);
    expect(completeLesson.body.data.enrollment.progressPercentage).toBe(100);
    expect(completeLesson.body.data.enrollment.status).toBe('COMPLETED');

    const submitQuiz = await request(app)
      .post(`/api/quizzes/${quiz._id}/submit`)
      .set('Authorization', `Bearer ${studentToken}`)
      .send({
        answers: [{ questionId: quiz.questions[0]._id, selectedOption: 1 }],
      });
    expect(submitQuiz.statusCode).toBe(201);
    expect(submitQuiz.body.data.attempt.passed).toBe(true);

    // Instructor sees enrolled student and progress
    const rosterRes = await request(app)
      .get(`/api/courses/${courseId}/students`)
      .set('Authorization', `Bearer ${instToken}`);
    expect(rosterRes.statusCode).toBe(200);
    expect(rosterRes.body.data.students.length).toBe(1);
    expect(rosterRes.body.data.students[0].progressPercentage).toBe(100);

    // Admin dashboard reflects updated totals
    const adminDash = await request(app)
      .get('/api/admin/dashboard')
      .set('Authorization', `Bearer ${adminToken}`);
    expect(adminDash.statusCode).toBe(200);
    expect(adminDash.body.data.stats.totalStudents).toBe(1);
    expect(adminDash.body.data.stats.totalEnrollments).toBe(1);
  });
});
