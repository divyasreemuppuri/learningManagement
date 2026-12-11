const request = require('supertest');
const app = require('../app');
const {
  createUserWithToken,
  createCategory,
  createPublishedCourseWithContent,
} = require('./helpers');

describe('Enrollment & Learning Progress API', () => {
  test('student enrolls in published course, prevents duplicate, and tracks progress', async () => {
    const { user: instructor } = await createUserWithToken({ role: 'INSTRUCTOR' });
    const { token: studentToken } = await createUserWithToken({ role: 'STUDENT' });
    const category = await createCategory('Data Science');
    const { course, lessons } = await createPublishedCourseWithContent(instructor._id, category._id);

    // Before enrollment: blocked from reading lesson content
    const blockedLessonRes = await request(app)
      .get(`/api/lessons/${lessons[0]._id}`)
      .set('Authorization', `Bearer ${studentToken}`);
    expect(blockedLessonRes.statusCode).toBe(403);

    // Enroll
    const enrollRes = await request(app)
      .post(`/api/enrollments/${course._id}`)
      .set('Authorization', `Bearer ${studentToken}`);
    expect(enrollRes.statusCode).toBe(201);
    expect(enrollRes.body.data.enrollment.progressPercentage).toBe(0);

    // Duplicate enrollment blocked with 409
    const dupRes = await request(app)
      .post(`/api/enrollments/${course._id}`)
      .set('Authorization', `Bearer ${studentToken}`);
    expect(dupRes.statusCode).toBe(409);

    // Access lesson after enrollment
    const lessonRes = await request(app)
      .get(`/api/lessons/${lessons[0]._id}`)
      .set('Authorization', `Bearer ${studentToken}`);
    expect(lessonRes.statusCode).toBe(200);
    expect(lessonRes.body.data.lesson.content).toBe('Secret enrolled lesson content 1');

    // Complete first of 2 lessons -> 50%
    const complete1 = await request(app)
      .patch(`/api/lessons/${lessons[0]._id}/complete`)
      .set('Authorization', `Bearer ${studentToken}`)
      .send({ completed: true });
    expect(complete1.statusCode).toBe(200);
    expect(complete1.body.data.enrollment.progressPercentage).toBe(50);
    expect(complete1.body.data.enrollment.status).toBe('ACTIVE');

    // Complete second of 2 lessons -> 100% & COMPLETED
    const complete2 = await request(app)
      .patch(`/api/lessons/${lessons[1]._id}/complete`)
      .set('Authorization', `Bearer ${studentToken}`)
      .send({ completed: true });
    expect(complete2.statusCode).toBe(200);
    expect(complete2.body.data.enrollment.progressPercentage).toBe(100);
    expect(complete2.body.data.enrollment.status).toBe('COMPLETED');
  });

  test('blocks enrollment in draft courses and non-student enrollments', async () => {
    const { user: instructor, token: instructorToken } = await createUserWithToken({
      role: 'INSTRUCTOR',
    });
    const { token: studentToken } = await createUserWithToken({ role: 'STUDENT' });
    const category = await createCategory('Design');
    const { course: draftCourse } = await createPublishedCourseWithContent(
      instructor._id,
      category._id,
      { status: 'DRAFT' }
    );

    const draftEnroll = await request(app)
      .post(`/api/enrollments/${draftCourse._id}`)
      .set('Authorization', `Bearer ${studentToken}`);
    expect(draftEnroll.statusCode).toBe(400);

    const unauthEnroll = await request(app).post(`/api/enrollments/${draftCourse._id}`);
    expect(unauthEnroll.statusCode).toBe(401);

    const instructorEnroll = await request(app)
      .post(`/api/enrollments/${draftCourse._id}`)
      .set('Authorization', `Bearer ${instructorToken}`);
    expect(instructorEnroll.statusCode).toBe(403);
  });
});
