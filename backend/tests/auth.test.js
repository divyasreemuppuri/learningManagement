const request = require('supertest');
const app = require('../app');
const { createUserWithToken } = require('./helpers');

describe('Authentication & Authorization API', () => {
  test('registers a new student successfully and returns JWT without password', async () => {
    const res = await request(app).post('/api/auth/register').send({
      name: 'Alice Student',
      email: 'alice@learnhub.dev',
      password: 'Password123',
      confirmPassword: 'Password123',
      role: 'STUDENT',
    });

    expect(res.statusCode).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.data.token).toBeTruthy();
    expect(res.body.data.user.role).toBe('STUDENT');
    expect(res.body.data.user.status).toBe('ACTIVE');
    expect(res.body.data.user.password).toBeUndefined();
  });

  test('registers an instructor with PENDING status and no login token', async () => {
    const res = await request(app).post('/api/auth/register').send({
      name: 'Bob Instructor',
      email: 'bob@learnhub.dev',
      password: 'Password123',
      confirmPassword: 'Password123',
      role: 'INSTRUCTOR',
    });

    expect(res.statusCode).toBe(201);
    expect(res.body.data.user.role).toBe('INSTRUCTOR');
    expect(res.body.data.user.status).toBe('PENDING');
    expect(res.body.data.token).toBeNull();
  });

  test('rejects duplicate email registration with 409', async () => {
    await createUserWithToken({ email: 'dup@learnhub.dev' });

    const res = await request(app).post('/api/auth/register').send({
      name: 'Duplicate User',
      email: 'dup@learnhub.dev',
      password: 'Password123',
      confirmPassword: 'Password123',
      role: 'STUDENT',
    });

    expect(res.statusCode).toBe(409);
    expect(res.body.success).toBe(false);
  });

  test('prevents public registration as ADMIN with 403', async () => {
    const res = await request(app).post('/api/auth/register').send({
      name: 'Hacker Admin',
      email: 'hacker@learnhub.dev',
      password: 'Password123',
      confirmPassword: 'Password123',
      role: 'ADMIN',
    });

    expect(res.statusCode).toBe(403);
  });

  test('logs in an active user and rejects wrong password', async () => {
    await createUserWithToken({
      email: 'login@learnhub.dev',
      password: 'Password123',
      role: 'STUDENT',
    });

    const validRes = await request(app).post('/api/auth/login').send({
      email: 'login@learnhub.dev',
      password: 'Password123',
    });
    expect(validRes.statusCode).toBe(200);
    expect(validRes.body.data.token).toBeTruthy();
    expect(validRes.body.data.user.password).toBeUndefined();

    const invalidRes = await request(app).post('/api/auth/login').send({
      email: 'login@learnhub.dev',
      password: 'WrongPassword1',
    });
    expect(invalidRes.statusCode).toBe(401);
  });

  test('blocks pending instructor and inactive user from logging in', async () => {
    await createUserWithToken({
      email: 'pending@learnhub.dev',
      role: 'INSTRUCTOR',
      status: 'PENDING',
    });
    await createUserWithToken({
      email: 'inactive@learnhub.dev',
      role: 'STUDENT',
      status: 'INACTIVE',
    });

    const pendingRes = await request(app).post('/api/auth/login').send({
      email: 'pending@learnhub.dev',
      password: 'Password123',
    });
    expect(pendingRes.statusCode).toBe(403);

    const inactiveRes = await request(app).post('/api/auth/login').send({
      email: 'inactive@learnhub.dev',
      password: 'Password123',
    });
    expect(inactiveRes.statusCode).toBe(403);
  });

  test('blocks unauthorized access and enforces role restrictions', async () => {
    const unauthRes = await request(app).get('/api/auth/me');
    expect(unauthRes.statusCode).toBe(401);

    const badTokenRes = await request(app)
      .get('/api/auth/me')
      .set('Authorization', 'Bearer invalid.token.here');
    expect(badTokenRes.statusCode).toBe(401);

    const { token: studentToken } = await createUserWithToken({ role: 'STUDENT' });

    const adminAttempt = await request(app)
      .get('/api/admin/dashboard')
      .set('Authorization', `Bearer ${studentToken}`);
    expect(adminAttempt.statusCode).toBe(403);

    const instructorAttempt = await request(app)
      .get('/api/dashboard/instructor')
      .set('Authorization', `Bearer ${studentToken}`);
    expect(instructorAttempt.statusCode).toBe(403);
  });

  test('prevents users from modifying their own role via profile update', async () => {
    const { token } = await createUserWithToken({ role: 'STUDENT' });

    const res = await request(app)
      .put('/api/users/profile')
      .set('Authorization', `Bearer ${token}`)
      .send({ name: 'Updated Name', role: 'ADMIN' });

    expect(res.statusCode).toBe(403);
  });
});
