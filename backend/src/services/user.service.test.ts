import { afterEach, describe, expect, it, vi } from 'vitest';
import { UserRepository } from '../repositories/user.repository';
import { buildUser } from '../test/fixtures';
import { UserService } from './user.service';

// Unit tests: the repository is replaced by spies, the DB is never queried
const userService = new UserService();

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllEnvs();
});

describe('UserService', () => {
  describe('findById', () => {
    it('returns the account information without the password', async () => {
      vi.spyOn(UserRepository.prototype, 'findById').mockResolvedValue(buildUser({ id: 1 }));

      const result = await userService.findById(1);

      expect(result).toMatchObject({ id: 1, email: 'jane@studio.com', firstName: 'Jane', lastName: 'Doe', admin: false });
      expect(result).not.toHaveProperty('password');
    });

    it('throws a 404 when the user does not exist', async () => {
      vi.spyOn(UserRepository.prototype, 'findById').mockResolvedValue(null);

      await expect(userService.findById(99)).rejects.toMatchObject({ statusCode: 404, message: 'User not found' });
    });
  });

  describe('delete', () => {
    it('deletes the account of the current user', async () => {
      vi.spyOn(UserRepository.prototype, 'findById').mockResolvedValue(buildUser({ id: 1 }));
      const deleteSpy = vi.spyOn(UserRepository.prototype, 'delete').mockResolvedValue(buildUser({ id: 1 }));

      await userService.delete(1, 1);

      expect(deleteSpy).toHaveBeenCalledWith(1);
    });

    it("throws a 403 when deleting someone else's account", async () => {
      const deleteSpy = vi.spyOn(UserRepository.prototype, 'delete');

      await expect(userService.delete(1, 2)).rejects.toMatchObject({
        statusCode: 403,
        message: 'You can only delete your own account',
      });
      expect(deleteSpy).not.toHaveBeenCalled();
    });

    it('throws a 404 when the user does not exist', async () => {
      vi.spyOn(UserRepository.prototype, 'findById').mockResolvedValue(null);

      await expect(userService.delete(99, 99)).rejects.toMatchObject({ statusCode: 404, message: 'User not found' });
    });
  });

  describe('promoteToAdmin', () => {
    it('throws a 403 outside development', async () => {
      vi.stubEnv('NODE_ENV', 'production');

      await expect(userService.promoteToAdmin(1)).rejects.toMatchObject({
        statusCode: 403,
        message: 'Admin self-promotion is only available in development',
      });
    });

    it('throws a 401 when there is no current user', async () => {
      vi.stubEnv('NODE_ENV', 'development');

      await expect(userService.promoteToAdmin(undefined)).rejects.toMatchObject({
        statusCode: 401,
        message: 'Unauthorized',
      });
    });

    it('promotes the current user to admin', async () => {
      vi.stubEnv('NODE_ENV', 'development');
      vi.spyOn(UserRepository.prototype, 'findById').mockResolvedValue(buildUser({ id: 1, admin: false }));
      const updateSpy = vi
        .spyOn(UserRepository.prototype, 'update')
        .mockResolvedValue(buildUser({ id: 1, admin: true }));

      const result = await userService.promoteToAdmin(1);

      expect(updateSpy).toHaveBeenCalledWith(1, { admin: true });
      expect(result.admin).toBe(true);
    });

    it('returns the user unchanged when already admin', async () => {
      vi.stubEnv('NODE_ENV', 'development');
      vi.spyOn(UserRepository.prototype, 'findById').mockResolvedValue(buildUser({ id: 1, admin: true }));
      const updateSpy = vi.spyOn(UserRepository.prototype, 'update');

      const result = await userService.promoteToAdmin(1);

      expect(updateSpy).not.toHaveBeenCalled();
      expect(result.admin).toBe(true);
    });
  });
});
