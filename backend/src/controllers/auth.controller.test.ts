import * as bcrypt from 'bcrypt';
import { describe, expect, it } from 'vitest';
import { prisma } from '../lib/prisma';
import { createUser, useTestServer } from '../test/integration';
import { verifyToken } from '../utils/jwt.util';

// Integration tests: real HTTP request (fetch) → route → controller → service → repository → test DB
const request = useTestServer();

describe('Auth routes', () => {
  describe('POST /api/auth/login', () => {
    it('logs in and returns the user with a valid token', async () => {
      const user = await createUser({ password: 'password123' });

      const response = await request<{ token: string }>('POST', '/api/auth/login', {
        body: { email: 'jane@studio.com', password: 'password123' },
      });

      expect(response.status).toBe(200);
      expect(response.body).toMatchObject({ id: user.id, email: 'jane@studio.com', firstName: 'Jane', admin: false });
      expect(verifyToken(response.body.token)).toMatchObject({ userId: user.id });
    });

    it('returns a 401 when the password is wrong', async () => {
      await createUser({ password: 'password123' });

      const response = await request('POST', '/api/auth/login', {
        body: { email: 'jane@studio.com', password: 'wrong-password' },
      });

      expect(response.status).toBe(401);
      expect(response.body).toEqual({ message: 'Invalid credentials' });
    });

    it('returns a 401 when the email is unknown', async () => {
      const response = await request('POST', '/api/auth/login', {
        body: { email: 'unknown@studio.com', password: 'password123' },
      });

      expect(response.status).toBe(401);
      expect(response.body).toEqual({ message: 'Invalid credentials' });
    });

    it.each([
      { case: 'the email is missing', body: { password: 'password123' }, message: 'Email is required' },
      { case: 'the password is missing', body: { email: 'jane@studio.com' }, message: 'Password is required' },
    ])('returns a 400 when $case', async ({ body, message }) => {
      const response = await request('POST', '/api/auth/login', { body });

      expect(response.status).toBe(400);
      expect(response.body).toEqual({ message });
    });
  });

  describe('POST /api/auth/register', () => {
    const newUser = { email: 'paul@studio.com', firstName: 'Paul', lastName: 'Martin', password: 'password123' };

    it('creates a non-admin account and returns a valid token', async () => {
      const response = await request<{ id: number; token: string }>('POST', '/api/auth/register', { body: newUser });

      expect(response.status).toBe(201);
      expect(response.body).toMatchObject({ email: newUser.email, firstName: 'Paul', lastName: 'Martin', admin: false });
      expect(verifyToken(response.body.token)).toMatchObject({ userId: response.body.id });

      // Saved in the DB with a hashed password
      const savedUser = await prisma.user.findUnique({ where: { email: newUser.email } });
      expect(savedUser?.password).not.toBe(newUser.password);
      expect(await bcrypt.compare(newUser.password, savedUser!.password)).toBe(true);
    });

    it.each([
      { field: 'email', message: 'Email is required' },
      { field: 'password', message: 'Password is required' },
      { field: 'firstName', message: 'First name is required' },
      { field: 'lastName', message: 'Last name is required' },
    ])('returns a 400 when $field is missing', async ({ field, message }) => {
      const response = await request('POST', '/api/auth/register', { body: { ...newUser, [field]: undefined } });

      expect(response.status).toBe(400);
      expect(response.body).toEqual({ message });
    });

    it('returns a 400 when the password is shorter than 8 characters', async () => {
      const response = await request('POST', '/api/auth/register', { body: { ...newUser, password: 'short' } });

      expect(response.status).toBe(400);
      expect(response.body).toEqual({ message: 'Password must be at least 8 characters' });
    });

    it('returns a 400 when the email is already used', async () => {
      await createUser({ email: newUser.email });

      const response = await request('POST', '/api/auth/register', { body: newUser });

      expect(response.status).toBe(400);
      expect(response.body).toEqual({ message: 'Email already exists' });
    });
  });
});
