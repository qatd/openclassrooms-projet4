import * as bcrypt from 'bcrypt';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { UserRepository } from '../repositories/user.repository';
import { buildUser } from '../test/fixtures';
import { verifyToken } from '../utils/jwt.util';
import { AuthService } from './auth.service';

// Unit tests: the repository is replaced by spies, the DB is never queried.
// bcrypt and the JWT are real: hashing and token generation are part of the tested logic.
const authService = new AuthService();

afterEach(() => {
  vi.restoreAllMocks();
});

describe('AuthService', () => {
  describe('login', () => {
    it('returns the user and a valid token when the credentials are right', async () => {
      const hashedPassword = await bcrypt.hash('password123', 10);
      vi.spyOn(UserRepository.prototype, 'findByEmail').mockResolvedValue(
        buildUser({ id: 1, password: hashedPassword }),
      );

      const result = await authService.login('jane@studio.com', 'password123');

      expect(result).toMatchObject({ id: 1, email: 'jane@studio.com', firstName: 'Jane', lastName: 'Doe', admin: false });
      expect(result).not.toHaveProperty('password');
      expect(verifyToken(result.token)).toMatchObject({ userId: 1 });
    });

    it('throws a 401 when the email is unknown', async () => {
      vi.spyOn(UserRepository.prototype, 'findByEmail').mockResolvedValue(null);

      await expect(authService.login('unknown@studio.com', 'password123')).rejects.toMatchObject({
        statusCode: 401,
        message: 'Invalid credentials',
      });
    });

    it('throws a 401 when the password is wrong', async () => {
      const hashedPassword = await bcrypt.hash('password123', 10);
      vi.spyOn(UserRepository.prototype, 'findByEmail').mockResolvedValue(buildUser({ password: hashedPassword }));

      await expect(authService.login('jane@studio.com', 'wrong-password')).rejects.toMatchObject({
        statusCode: 401,
        message: 'Invalid credentials',
      });
    });
  });

  describe('register', () => {
    const newUser = { email: 'new@studio.com', firstName: 'Paul', lastName: 'Martin', password: 'password123' };

    it('creates a non-admin account with a hashed password and returns a valid token', async () => {
      vi.spyOn(UserRepository.prototype, 'findByEmail').mockResolvedValue(null);
      const createSpy = vi
        .spyOn(UserRepository.prototype, 'create')
        .mockResolvedValue(buildUser({ id: 2, email: newUser.email, firstName: 'Paul', lastName: 'Martin' }));

      const result = await authService.register(newUser);

      const savedData = createSpy.mock.calls[0][0];
      expect(savedData).toMatchObject({ email: newUser.email, firstName: 'Paul', lastName: 'Martin', admin: false });
      // The password is never stored in plain text
      expect(savedData.password).not.toBe(newUser.password);
      expect(await bcrypt.compare(newUser.password, savedData.password)).toBe(true);
      expect(result).toMatchObject({ id: 2, email: newUser.email });
      expect(verifyToken(result.token)).toMatchObject({ userId: 2 });
    });

    it('throws a 400 when the email is already used', async () => {
      vi.spyOn(UserRepository.prototype, 'findByEmail').mockResolvedValue(buildUser({ email: newUser.email }));
      const createSpy = vi.spyOn(UserRepository.prototype, 'create');

      await expect(authService.register(newUser)).rejects.toMatchObject({
        statusCode: 400,
        message: 'Email already exists',
      });
      expect(createSpy).not.toHaveBeenCalled();
    });
  });
});
