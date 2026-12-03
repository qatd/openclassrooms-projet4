import type { Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import { Prisma } from '@prisma/client';
import * as bcrypt from 'bcrypt';
import { afterAll, beforeAll, beforeEach } from 'vitest';
import app from '../app';
import { prisma } from '../lib/prisma';
import { generateToken } from '../utils/jwt.util';

// Id that never exists in the test DB, for the "not found" cases
export const UNKNOWN_ID = 999999;

type RequestOptions = {
  body?: unknown;
  token?: string;
};

// Empties the test DB. Children first: a participation points to a session and a user, a session to a teacher
const resetDb = async (): Promise<void> => {
  await prisma.sessionParticipation.deleteMany();
  await prisma.session.deleteMany();
  await prisma.teacher.deleteMany();
  await prisma.user.deleteMany();
};

// Called once at the top of an integration test file:
// starts the real app on a free port, empties the DB before each test, and returns `request`
export const useTestServer = () => {
  let server: Server;
  let baseUrl = '';

  beforeAll(async () => {
    // Port 0: the system picks a free port
    server = await new Promise<Server>((resolve) => {
      const startedServer = app.listen(0, () => resolve(startedServer));
    });
    const { port } = server.address() as AddressInfo;
    baseUrl = `http://localhost:${port}`;
  });

  beforeEach(resetDb);

  afterAll(async () => {
    await new Promise((resolve) => server.close(resolve));
    await prisma.$disconnect();
  });

  // Sends a real HTTP request with the native fetch, as a client would.
  // `TBody`: shape of the JSON response, given by the tests that read its fields
  const request = async <TBody = unknown>(
    method: string,
    path: string,
    { body, token }: RequestOptions = {},
  ): Promise<{ status: number; body: TBody }> => {
    const response = await fetch(`${baseUrl}${path}`, {
      method,
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: body === undefined ? undefined : JSON.stringify(body),
    });

    return { status: response.status, body: (await response.json()) as TBody };
  };

  return request;
};

// Rows created directly in the test DB (the "arrange" part of a test).
// Admins are created here too: promote-admin is disabled outside development.
// The returned token lets the test call the protected routes as this user.
export const createUser = async ({ password = 'password123', ...data }: Partial<Prisma.UserCreateInput> = {}) => {
  const user = await prisma.user.create({
    data: {
      email: 'jane@studio.com',
      firstName: 'Jane',
      lastName: 'Doe',
      ...data,
      password: await bcrypt.hash(password, 10),
    },
  });

  return { ...user, token: generateToken(user.id) };
};

export const createTeacher = (data: Partial<Prisma.TeacherCreateInput> = {}) =>
  prisma.teacher.create({ data: { firstName: 'Margot', lastName: 'Delahaye', ...data } });

export const createSession = (teacherId: number, data: Partial<Prisma.SessionUncheckedCreateInput> = {}) =>
  prisma.session.create({
    data: {
      name: 'Morning yoga',
      date: new Date('2026-02-01'),
      description: 'A gentle session to start the day',
      teacherId,
      ...data,
    },
  });
