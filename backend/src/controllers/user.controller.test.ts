import { describe, expect, it } from 'vitest';
import { prisma } from '../lib/prisma';
import { createUser, UNKNOWN_ID, useTestServer } from '../test/integration';

// Integration tests: real HTTP request (fetch) → route → controller → service → repository → test DB
const request = useTestServer();

describe('User routes', () => {
  describe('GET /api/user/:id', () => {
    it('returns the account information without the password', async () => {
      const user = await createUser();

      const response = await request('GET', `/api/user/${user.id}`, { token: user.token });

      expect(response.status).toBe(200);
      expect(response.body).toMatchObject({
        id: user.id,
        email: 'jane@studio.com',
        firstName: 'Jane',
        lastName: 'Doe',
        admin: false,
      });
      expect(response.body).not.toHaveProperty('password');
    });

    it('returns a 404 when the user does not exist', async () => {
      const { token } = await createUser();

      const response = await request('GET', `/api/user/${UNKNOWN_ID}`, { token });

      expect(response.status).toBe(404);
      expect(response.body).toEqual({ message: 'User not found' });
    });
  });

  describe('DELETE /api/user/:id', () => {
    it('deletes the account of the current user', async () => {
      const user = await createUser();

      const response = await request('DELETE', `/api/user/${user.id}`, { token: user.token });

      expect(response.status).toBe(200);
      expect(response.body).toEqual({ message: 'User deleted successfully' });
      expect(await prisma.user.findUnique({ where: { id: user.id } })).toBeNull();
    });

    it("returns a 403 when deleting someone else's account", async () => {
      const user = await createUser();
      const otherUser = await createUser({ email: 'other@studio.com' });

      const response = await request('DELETE', `/api/user/${otherUser.id}`, { token: user.token });

      expect(response.status).toBe(403);
      expect(response.body).toEqual({ message: 'You can only delete your own account' });
      expect(await prisma.user.findUnique({ where: { id: otherUser.id } })).not.toBeNull();
    });
  });
});
