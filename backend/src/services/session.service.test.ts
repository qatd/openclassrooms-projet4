import { afterEach, describe, expect, it, vi } from 'vitest';
import { ParticipationRepository } from '../repositories/participation.repository';
import { SessionRepository } from '../repositories/session.repository';
import { TeacherRepository } from '../repositories/teacher.repository';
import { UserRepository } from '../repositories/user.repository';
import { buildSession, buildTeacher, buildUser } from '../test/fixtures';
import { SessionService } from './session.service';

// Unit tests: the repositories are replaced by spies, the DB is never queried
const sessionService = new SessionService();

// Setups shared by many tests
const givenCurrentUser = (admin: boolean) =>
  vi.spyOn(UserRepository.prototype, 'findById').mockResolvedValue(buildUser({ id: 1, admin }));
const givenSessionExists = (exists: boolean) =>
  vi.spyOn(SessionRepository.prototype, 'findById').mockResolvedValue(exists ? buildSession() : null);
const givenTeacherExists = (exists: boolean) =>
  vi.spyOn(TeacherRepository.prototype, 'findById').mockResolvedValue(exists ? buildTeacher() : null);

const newSession = {
  name: 'Evening yoga',
  date: '2026-02-01',
  description: 'A calm session to end the day',
  teacherId: 1,
};

afterEach(() => {
  vi.restoreAllMocks();
});

describe('SessionService', () => {
  describe('findAll', () => {
    it("returns the sessions with the teacher's name and the participants' ids", async () => {
      const session = buildSession({
        participants: [{ sessionId: 1, userId: 2, user: buildUser({ id: 2 }) }],
      });
      vi.spyOn(SessionRepository.prototype, 'findAll').mockResolvedValue([session]);

      const result = await sessionService.findAll();

      expect(result).toEqual([
        {
          id: 1,
          name: 'Morning yoga',
          date: session.date,
          description: 'A gentle session to start the day',
          teacher: { id: 1, firstName: 'Margot', lastName: 'Delahaye' },
          users: [2],
          createdAt: session.createdAt,
          updatedAt: session.updatedAt,
        },
      ]);
    });
  });

  describe('findById', () => {
    it('returns the session information', async () => {
      vi.spyOn(SessionRepository.prototype, 'findByIdWithDetails').mockResolvedValue(buildSession({ id: 3 }));

      const result = await sessionService.findById(3);

      expect(result).toMatchObject({ id: 3, name: 'Morning yoga', teacher: { firstName: 'Margot' }, users: [] });
    });

    it('throws a 404 when the session does not exist', async () => {
      vi.spyOn(SessionRepository.prototype, 'findByIdWithDetails').mockResolvedValue(null);

      await expect(sessionService.findById(99)).rejects.toMatchObject({ statusCode: 404, message: 'Session not found' });
    });
  });

  describe('create', () => {
    it('creates the session when the current user is an admin', async () => {
      givenCurrentUser(true);
      givenTeacherExists(true);
      const createSpy = vi
        .spyOn(SessionRepository.prototype, 'create')
        .mockResolvedValue(buildSession({ id: 5, name: newSession.name }));

      const result = await sessionService.create(1, newSession);

      expect(createSpy).toHaveBeenCalledWith({
        name: newSession.name,
        date: new Date(newSession.date),
        description: newSession.description,
        teacherId: 1,
      });
      expect(result).toMatchObject({ id: 5, name: newSession.name });
    });

    it('throws a 401 when there is no current user', async () => {
      await expect(sessionService.create(undefined, newSession)).rejects.toMatchObject({
        statusCode: 401,
        message: 'Unauthorized',
      });
    });

    it('throws a 403 when the current user is not an admin', async () => {
      givenCurrentUser(false);
      const createSpy = vi.spyOn(SessionRepository.prototype, 'create');

      await expect(sessionService.create(1, newSession)).rejects.toMatchObject({
        statusCode: 403,
        message: 'Admin access required',
      });
      expect(createSpy).not.toHaveBeenCalled();
    });

    it('throws a 404 when the teacher does not exist', async () => {
      givenCurrentUser(true);
      givenTeacherExists(false);

      await expect(sessionService.create(1, newSession)).rejects.toMatchObject({
        statusCode: 404,
        message: 'Teacher not found',
      });
    });
  });

  describe('update', () => {
    it('updates every field sent by the client', async () => {
      givenCurrentUser(true);
      givenSessionExists(true);
      givenTeacherExists(true);
      const updateSpy = vi.spyOn(SessionRepository.prototype, 'update').mockResolvedValue(buildSession());

      await sessionService.update(1, 1, newSession);

      expect(updateSpy).toHaveBeenCalledWith(1, {
        name: newSession.name,
        date: new Date(newSession.date),
        description: newSession.description,
        teacherId: 1,
      });
    });

    it('updates only the fields sent by the client', async () => {
      givenCurrentUser(true);
      givenSessionExists(true);
      const updateSpy = vi.spyOn(SessionRepository.prototype, 'update').mockResolvedValue(buildSession());

      await sessionService.update(1, 1, { name: 'New name' });

      expect(updateSpy).toHaveBeenCalledWith(1, { name: 'New name' });
    });

    it('throws a 403 when the current user is not an admin', async () => {
      givenCurrentUser(false);

      await expect(sessionService.update(1, 1, { name: 'New name' })).rejects.toMatchObject({
        statusCode: 403,
        message: 'Admin access required',
      });
    });

    it('throws a 404 when the session does not exist', async () => {
      givenCurrentUser(true);
      givenSessionExists(false);

      await expect(sessionService.update(1, 99, { name: 'New name' })).rejects.toMatchObject({
        statusCode: 404,
        message: 'Session not found',
      });
    });

    it('throws a 404 when the new teacher does not exist', async () => {
      givenCurrentUser(true);
      givenSessionExists(true);
      givenTeacherExists(false);

      await expect(sessionService.update(1, 1, { teacherId: 99 })).rejects.toMatchObject({
        statusCode: 404,
        message: 'Teacher not found',
      });
    });
  });

  describe('delete', () => {
    it('deletes the session when the current user is an admin', async () => {
      givenCurrentUser(true);
      givenSessionExists(true);
      const deleteSpy = vi.spyOn(SessionRepository.prototype, 'delete').mockResolvedValue(buildSession());

      await sessionService.delete(1, 1);

      expect(deleteSpy).toHaveBeenCalledWith(1);
    });

    it('throws a 403 when the current user is not an admin', async () => {
      givenCurrentUser(false);
      const deleteSpy = vi.spyOn(SessionRepository.prototype, 'delete');

      await expect(sessionService.delete(1, 1)).rejects.toMatchObject({
        statusCode: 403,
        message: 'Admin access required',
      });
      expect(deleteSpy).not.toHaveBeenCalled();
    });

    it('throws a 404 when the session does not exist', async () => {
      givenCurrentUser(true);
      givenSessionExists(false);

      await expect(sessionService.delete(1, 99)).rejects.toMatchObject({
        statusCode: 404,
        message: 'Session not found',
      });
    });
  });

  describe('participate', () => {
    it('adds the current user to the session', async () => {
      givenSessionExists(true);
      givenCurrentUser(false);
      vi.spyOn(ParticipationRepository.prototype, 'find').mockResolvedValue(null);
      const createSpy = vi
        .spyOn(ParticipationRepository.prototype, 'create')
        .mockResolvedValue({ sessionId: 1, userId: 1 });

      await sessionService.participate(1, 1, 1);

      expect(createSpy).toHaveBeenCalledWith(1, 1);
    });

    it('throws a 403 when joining for someone else', async () => {
      await expect(sessionService.participate(1, 1, 2)).rejects.toMatchObject({
        statusCode: 403,
        message: 'You can only join or leave a session for yourself',
      });
    });

    it('throws a 404 when the session does not exist', async () => {
      givenSessionExists(false);

      await expect(sessionService.participate(1, 99, 1)).rejects.toMatchObject({
        statusCode: 404,
        message: 'Session not found',
      });
    });

    it('throws a 404 when the user does not exist', async () => {
      givenSessionExists(true);
      vi.spyOn(UserRepository.prototype, 'findById').mockResolvedValue(null);

      await expect(sessionService.participate(1, 1, 1)).rejects.toMatchObject({
        statusCode: 404,
        message: 'User not found',
      });
    });

    it('throws a 400 when the user already participates', async () => {
      givenSessionExists(true);
      givenCurrentUser(false);
      vi.spyOn(ParticipationRepository.prototype, 'find').mockResolvedValue({ sessionId: 1, userId: 1 });

      await expect(sessionService.participate(1, 1, 1)).rejects.toMatchObject({
        statusCode: 400,
        message: 'User already participating in this session',
      });
    });
  });

  describe('unparticipate', () => {
    it('removes the current user from the session', async () => {
      vi.spyOn(ParticipationRepository.prototype, 'find').mockResolvedValue({ sessionId: 1, userId: 1 });
      const deleteSpy = vi
        .spyOn(ParticipationRepository.prototype, 'delete')
        .mockResolvedValue({ sessionId: 1, userId: 1 });

      await sessionService.unparticipate(1, 1, 1);

      expect(deleteSpy).toHaveBeenCalledWith(1, 1);
    });

    it('throws a 403 when leaving for someone else', async () => {
      await expect(sessionService.unparticipate(1, 1, 2)).rejects.toMatchObject({
        statusCode: 403,
        message: 'You can only join or leave a session for yourself',
      });
    });

    it('throws a 404 when the user does not participate', async () => {
      vi.spyOn(ParticipationRepository.prototype, 'find').mockResolvedValue(null);

      await expect(sessionService.unparticipate(1, 1, 1)).rejects.toMatchObject({
        statusCode: 404,
        message: 'Participation not found',
      });
    });
  });
});
