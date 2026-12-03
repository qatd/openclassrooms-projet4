import { describe, expect, it } from 'vitest';
import { prisma } from '../lib/prisma';
import { createSession, createTeacher, createUser, UNKNOWN_ID, useTestServer } from '../test/integration';

// Integration tests: real HTTP request (fetch) → route → controller → service → repository → test DB
const request = useTestServer();

const createAdmin = () => createUser({ email: 'admin@studio.com', admin: true });

describe('Session routes', () => {
  describe('GET /api/session', () => {
    it('returns a 401 when the user is not logged in', async () => {
      const response = await request('GET', '/api/session');

      expect(response.status).toBe(401);
      expect(response.body).toEqual({ message: 'No token provided' });
    });

    it('returns a 401 when the token is invalid', async () => {
      const response = await request('GET', '/api/session', { token: 'not-a-valid-token' });

      expect(response.status).toBe(401);
      expect(response.body).toEqual({ message: 'Invalid or expired token' });
    });

    it("returns the sessions with the teacher and the participants' ids", async () => {
      const user = await createUser();
      const teacher = await createTeacher();
      const session = await createSession(teacher.id);
      await prisma.sessionParticipation.create({ data: { sessionId: session.id, userId: user.id } });

      const response = await request<unknown[]>('GET', '/api/session', { token: user.token });

      expect(response.status).toBe(200);
      expect(response.body).toHaveLength(1);
      expect(response.body[0]).toMatchObject({
        id: session.id,
        name: 'Morning yoga',
        teacher: { id: teacher.id, firstName: 'Margot', lastName: 'Delahaye' },
        users: [user.id],
      });
    });
  });

  describe('GET /api/session/:id', () => {
    it('returns the session information', async () => {
      const { token } = await createUser();
      const teacher = await createTeacher();
      const session = await createSession(teacher.id);

      const response = await request('GET', `/api/session/${session.id}`, { token });

      expect(response.status).toBe(200);
      expect(response.body).toMatchObject({
        id: session.id,
        name: 'Morning yoga',
        date: '2026-02-01T00:00:00.000Z',
        description: 'A gentle session to start the day',
        teacher: { firstName: 'Margot', lastName: 'Delahaye' },
        users: [],
      });
    });

    it('returns a 404 when the session does not exist', async () => {
      const { token } = await createUser();

      const response = await request('GET', `/api/session/${UNKNOWN_ID}`, { token });

      expect(response.status).toBe(404);
      expect(response.body).toEqual({ message: 'Session not found' });
    });
  });

  describe('POST /api/session', () => {
    const newSession = { name: 'Evening yoga', date: '2026-03-01', description: 'A calm session to end the day' };

    it('creates the session when the user is an admin', async () => {
      const admin = await createAdmin();
      const teacher = await createTeacher();

      const response = await request<{ id: number }>('POST', '/api/session', {
        token: admin.token,
        body: { ...newSession, teacherId: teacher.id },
      });

      expect(response.status).toBe(201);
      expect(response.body).toMatchObject({ name: 'Evening yoga', teacher: { id: teacher.id }, users: [] });
      expect(await prisma.session.findUnique({ where: { id: response.body.id } })).not.toBeNull();
    });

    it('returns a 403 when the user is not an admin', async () => {
      const { token } = await createUser();
      const teacher = await createTeacher();

      const response = await request('POST', '/api/session', { token, body: { ...newSession, teacherId: teacher.id } });

      expect(response.status).toBe(403);
      expect(response.body).toEqual({ message: 'Admin access required' });
      expect(await prisma.session.count()).toBe(0);
    });

    it.each([
      { field: 'name', message: 'Name is required' },
      { field: 'date', message: 'Date is required' },
      { field: 'description', message: 'Description is required' },
      { field: 'teacherId', message: 'Teacher ID is required' },
    ])('returns a 400 when $field is missing', async ({ field, message }) => {
      const admin = await createAdmin();
      const teacher = await createTeacher();

      const response = await request('POST', '/api/session', {
        token: admin.token,
        body: { ...newSession, teacherId: teacher.id, [field]: undefined },
      });

      expect(response.status).toBe(400);
      expect(response.body).toEqual({ message });
    });
  });

  describe('PUT /api/session/:id', () => {
    it('updates the session when the user is an admin', async () => {
      const admin = await createAdmin();
      const teacher = await createTeacher();
      const session = await createSession(teacher.id);

      const response = await request('PUT', `/api/session/${session.id}`, {
        token: admin.token,
        body: { name: 'Updated yoga', description: 'New description' },
      });

      expect(response.status).toBe(200);
      expect(response.body).toMatchObject({ id: session.id, name: 'Updated yoga', description: 'New description' });
      const savedSession = await prisma.session.findUnique({ where: { id: session.id } });
      expect(savedSession).toMatchObject({ name: 'Updated yoga', description: 'New description' });
    });

    it('returns a 403 when the user is not an admin', async () => {
      const { token } = await createUser();
      const teacher = await createTeacher();
      const session = await createSession(teacher.id);

      const response = await request('PUT', `/api/session/${session.id}`, { token, body: { name: 'Updated yoga' } });

      expect(response.status).toBe(403);
      expect(response.body).toEqual({ message: 'Admin access required' });
    });

    it('returns a 404 when the session does not exist', async () => {
      const admin = await createAdmin();

      const response = await request('PUT', `/api/session/${UNKNOWN_ID}`, {
        token: admin.token,
        body: { name: 'Updated yoga' },
      });

      expect(response.status).toBe(404);
      expect(response.body).toEqual({ message: 'Session not found' });
    });
  });

  describe('DELETE /api/session/:id', () => {
    it('deletes the session when the user is an admin', async () => {
      const admin = await createAdmin();
      const teacher = await createTeacher();
      const session = await createSession(teacher.id);

      const response = await request('DELETE', `/api/session/${session.id}`, { token: admin.token });

      expect(response.status).toBe(200);
      expect(response.body).toEqual({ message: 'Session deleted successfully' });
      expect(await prisma.session.findUnique({ where: { id: session.id } })).toBeNull();
    });

    it('returns a 403 when the user is not an admin', async () => {
      const { token } = await createUser();
      const teacher = await createTeacher();
      const session = await createSession(teacher.id);

      const response = await request('DELETE', `/api/session/${session.id}`, { token });

      expect(response.status).toBe(403);
      expect(response.body).toEqual({ message: 'Admin access required' });
      expect(await prisma.session.findUnique({ where: { id: session.id } })).not.toBeNull();
    });

    it('returns a 404 when the session does not exist', async () => {
      const admin = await createAdmin();

      const response = await request('DELETE', `/api/session/${UNKNOWN_ID}`, { token: admin.token });

      expect(response.status).toBe(404);
      expect(response.body).toEqual({ message: 'Session not found' });
    });
  });

  describe('POST /api/session/:id/participate/:userId', () => {
    it('adds the current user to the session', async () => {
      const user = await createUser();
      const teacher = await createTeacher();
      const session = await createSession(teacher.id);

      const response = await request('POST', `/api/session/${session.id}/participate/${user.id}`, {
        token: user.token,
      });

      expect(response.status).toBe(200);
      expect(response.body).toEqual({ message: 'Successfully joined the session' });
      const participation = await prisma.sessionParticipation.findUnique({
        where: { sessionId_userId: { sessionId: session.id, userId: user.id } },
      });
      expect(participation).not.toBeNull();
    });

    it('returns a 403 when joining for someone else', async () => {
      const user = await createUser();
      const otherUser = await createUser({ email: 'other@studio.com' });
      const teacher = await createTeacher();
      const session = await createSession(teacher.id);

      const response = await request('POST', `/api/session/${session.id}/participate/${otherUser.id}`, {
        token: user.token,
      });

      expect(response.status).toBe(403);
      expect(response.body).toEqual({ message: 'You can only join or leave a session for yourself' });
    });

    it('returns a 400 when the user already participates', async () => {
      const user = await createUser();
      const teacher = await createTeacher();
      const session = await createSession(teacher.id);
      await prisma.sessionParticipation.create({ data: { sessionId: session.id, userId: user.id } });

      const response = await request('POST', `/api/session/${session.id}/participate/${user.id}`, {
        token: user.token,
      });

      expect(response.status).toBe(400);
      expect(response.body).toEqual({ message: 'User already participating in this session' });
    });
  });

  describe('DELETE /api/session/:id/participate/:userId', () => {
    it('removes the current user from the session', async () => {
      const user = await createUser();
      const teacher = await createTeacher();
      const session = await createSession(teacher.id);
      await prisma.sessionParticipation.create({ data: { sessionId: session.id, userId: user.id } });

      const response = await request('DELETE', `/api/session/${session.id}/participate/${user.id}`, {
        token: user.token,
      });

      expect(response.status).toBe(200);
      expect(response.body).toEqual({ message: 'Successfully left the session' });
      expect(await prisma.sessionParticipation.count()).toBe(0);
    });

    it('returns a 404 when the user does not participate', async () => {
      const user = await createUser();
      const teacher = await createTeacher();
      const session = await createSession(teacher.id);

      const response = await request('DELETE', `/api/session/${session.id}/participate/${user.id}`, {
        token: user.token,
      });

      expect(response.status).toBe(404);
      expect(response.body).toEqual({ message: 'Participation not found' });
    });
  });
});
