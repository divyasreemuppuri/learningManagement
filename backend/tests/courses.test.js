const request = require('supertest');
const mongoose = require('mongoose');
const app = require('../app');
const Enrollment = require('../models/Enrollment');
const {
  createUserWithToken,
  createCategory,
  createPublishedCourseWithContent,
} = require('./helpers');

describe('Courses, Sections & Lessons API', () => {
  test('instructor creates, retrieves, updates, publishes, and deletes a course', async () => {
    const { token: instructorToken } = await createUserWithToken({ role: 'INSTRUCTOR' });
    const category = await createCategory('Web Development');

    // Create draft course
    const createRes = await request(app)
      .post('/api/courses')
      .set('Authorization', `Bearer ${instructorToken}`)
      .send({
        title: 'Clean React Architecture',
        shortDescription: 'Modular patterns for React apps',
        description: 'Detailed guide on structuring scalable React applications.',
        category: category._id.toString(),
        difficulty: 'INTERMEDIATE',
        estimatedDuration: '6 hours',
        learningObjectives: ['Design clean hooks', 'Test components'],
        status: 'DRAFT',
      });

    expect(createRes.statusCode).toBe(201);
    const courseId = createRes.body.data.course._id;

    // Draft should not appear in public catalog
    const publicBeforePublish = await request(app).get('/api/courses');
    expect(publicBeforePublish.statusCode).toBe(200);
    expect(publicBeforePublish.body.data.courses.length).toBe(0);

    // Publish course
    const publishRes = await request(app)
      .patch(`/api/courses/${courseId}/publish`)
      .set('Authorization', `Bearer ${instructorToken}`)
      .send({ status: 'PUBLISHED' });
    expect(publishRes.statusCode).toBe(200);
    expect(publishRes.body.data.course.status).toBe('PUBLISHED');

    // Now visible in public catalog
    const publicAfterPublish = await request(app).get('/api/courses');
    expect(publicAfterPublish.body.data.courses.length).toBe(1);

    // Update course
    const updateRes = await request(app)
      .put(`/api/courses/${courseId}`)
      .set('Authorization', `Bearer ${instructorToken}`)
      .send({ title: 'Clean React Architecture v2' });
    expect(updateRes.statusCode).toBe(200);
    expect(updateRes.body.data.course.title).toBe('Clean React Architecture v2');

    // Delete course when no enrollments exist
    const deleteRes = await request(app)
      .delete(`/api/courses/${courseId}`)
      .set('Authorization', `Bearer ${instructorToken}`);
    expect(deleteRes.statusCode).toBe(200);
  });

  test('rejects invalid course data (422) and invalid ObjectId (400)', async () => {
    const { token: instructorToken } = await createUserWithToken({ role: 'INSTRUCTOR' });

    const invalidRes = await request(app)
      .post('/api/courses')
      .set('Authorization', `Bearer ${instructorToken}`)
      .send({ title: 'A' });
    expect(invalidRes.statusCode).toBe(422);

    const badIdRes = await request(app).get('/api/courses/not-a-valid-id');
    expect(badIdRes.statusCode).toBe(400);

    const missingRes = await request(app).get(`/api/courses/${new mongoose.Types.ObjectId()}`);
    expect(missingRes.statusCode).toBe(404);
  });

  test('prevents another instructor from modifying or deleting a course they do not own', async () => {
    const { user: owner } = await createUserWithToken({ role: 'INSTRUCTOR' });
    const { token: otherToken } = await createUserWithToken({ role: 'INSTRUCTOR' });
    const category = await createCategory('Cloud');
    const { course } = await createPublishedCourseWithContent(owner._id, category._id);

    const editRes = await request(app)
      .put(`/api/courses/${course._id}`)
      .set('Authorization', `Bearer ${otherToken}`)
      .send({ title: 'Hijacked Course' });
    expect(editRes.statusCode).toBe(403);

    const deleteRes = await request(app)
      .delete(`/api/courses/${course._id}`)
      .set('Authorization', `Bearer ${otherToken}`);
    expect(deleteRes.statusCode).toBe(403);
  });

  test('prevents instructor from deleting a course with active enrollments', async () => {
    const { user: owner, token: ownerToken } = await createUserWithToken({ role: 'INSTRUCTOR' });
    const { user: student } = await createUserWithToken({ role: 'STUDENT' });
    const category = await createCategory('Security');
    const { course } = await createPublishedCourseWithContent(owner._id, category._id);

    await Enrollment.create({ student: student._id, course: course._id });

    const deleteRes = await request(app)
      .delete(`/api/courses/${course._id}`)
      .set('Authorization', `Bearer ${ownerToken}`);
    expect(deleteRes.statusCode).toBe(409);
  });
});
