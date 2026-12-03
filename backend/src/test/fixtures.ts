import { Teacher, User } from '@prisma/client';
import { SessionWithDetails } from '../repositories/session.repository';

// Fake rows shaped like what Prisma returns, used by the unit tests instead of the DB.
// `overrides` changes only the fields that matter for a given test.
const date = new Date('2026-01-15T00:00:00.000Z');

export const buildUser = (overrides: Partial<User> = {}): User => ({
  id: 1,
  email: 'jane@studio.com',
  firstName: 'Jane',
  lastName: 'Doe',
  password: 'hashed-password',
  admin: false,
  createdAt: date,
  updatedAt: date,
  ...overrides,
});

export const buildTeacher = (overrides: Partial<Teacher> = {}): Teacher => ({
  id: 1,
  firstName: 'Margot',
  lastName: 'Delahaye',
  createdAt: date,
  updatedAt: date,
  ...overrides,
});

export const buildSession = (overrides: Partial<SessionWithDetails> = {}): SessionWithDetails => ({
  id: 1,
  name: 'Morning yoga',
  date,
  description: 'A gentle session to start the day',
  teacherId: 1,
  createdAt: date,
  updatedAt: date,
  teacher: buildTeacher(),
  participants: [],
  ...overrides,
});
