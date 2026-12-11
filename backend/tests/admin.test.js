const request = require('supertest');
const app = require('../app');
const { createUserWithToken } = require('./helpers');

describe('Admin Management API', () => {
  test('admin approves pending instructor, manages users, categories, announcements, and analytics', async () => {
    const { token: adminToken } = await createUserWithToken({ role: 'ADMIN' });
    const { user: pendingInstructor } = await createUserWithToken({
      email: 'new.instructor@learnhub.dev',
      role: 'INSTRUCTOR',
      status: 'PENDING',
    });

    // Approve instructor
    const approveRes = await request(app)
      .patch(`/api/admin/instructors/${pendingInstructor._id}/approval`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ decision: 'APPROVE' });
    expect(approveRes.statusCode).toBe(200);
    expect(approveRes.body.data.user.status).toBe('ACTIVE');

    // Now instructor can log in
    const loginRes = await request(app).post('/api/auth/login').send({
      email: 'new.instructor@learnhub.dev',
      password: 'Password123',
    });
    expect(loginRes.statusCode).toBe(200);

    // Create category
    const catRes = await request(app)
      .post('/api/admin/categories')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ name: 'DevOps', description: 'CI/CD and containers' });
    expect(catRes.statusCode).toBe(201);

    // Create announcement
    const annRes = await request(app)
      .post('/api/admin/announcements')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        title: 'Maintenance Notice',
        message: 'System updates complete.',
        targetAudience: 'ALL',
      });
    expect(annRes.statusCode).toBe(201);

    // Admin dashboard stats
    const dashRes = await request(app)
      .get('/api/admin/dashboard')
      .set('Authorization', `Bearer ${adminToken}`);
    expect(dashRes.statusCode).toBe(200);
    expect(dashRes.body.data.stats.totalInstructors).toBe(1);
    expect(Array.isArray(dashRes.body.data.enrollmentTrends)).toBe(true);
  });
});
