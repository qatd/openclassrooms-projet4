import { describe, expect, it } from 'vitest';
import { createTeacher, createUser, UNKNOWN_ID, useTestServer } from '../test/integration';

// Integration tests: real HTTP request (fetch) → route → controller → service → repository → test DB
const request = useTestServer();

describe('Teacher routes', () => {
  describe('GET /api/teacher', () => {
    it('returns every teacher', async () => {
      const { token } = await createUser();
      await createTeacher({ firstName: 'Margot' });
      await createTeacher({ firstName: 'Hélène' });

      const response = await request<{ firstName: string }[]>('GET', '/api/teacher', { token });

      expect(response.status).toBe(200);
      const firstNames = response.body.map((teacher) => teacher.firstName);
      expect(firstNames.sort()).toEqual(['Hélène', 'Margot']);
    });
  });

  describe('GET /api/teacher/:id', () => {
    it('returns the teacher', async () => {
      const { token } = await createUser();
      const teacher = await createTeacher();

      const response = await request('GET', `/api/teacher/${teacher.id}`, { token });

      expect(response.status).toBe(200);
      expect(response.body).toMatchObject({ id: teacher.id, firstName: 'Margot', lastName: 'Delahaye' });
    });

    it('returns a 404 when the teacher does not exist', async () => {
      const { token } = await createUser();

      const response = await request('GET', `/api/teacher/${UNKNOWN_ID}`, { token });

      expect(response.status).toBe(404);
      expect(response.body).toEqual({ message: 'Teacher not found' });
    });
  });
});
