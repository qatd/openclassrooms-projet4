import { afterEach, describe, expect, it, vi } from 'vitest';
import { TeacherRepository } from '../repositories/teacher.repository';
import { buildTeacher } from '../test/fixtures';
import { TeacherService } from './teacher.service';

// Unit tests: the repository is replaced by spies, the DB is never queried
const teacherService = new TeacherService();

afterEach(() => {
  vi.restoreAllMocks();
});

describe('TeacherService', () => {
  describe('findAll', () => {
    it('returns every teacher', async () => {
      const teachers = [buildTeacher({ id: 1 }), buildTeacher({ id: 2, firstName: 'Hélène' })];
      vi.spyOn(TeacherRepository.prototype, 'findAll').mockResolvedValue(teachers);

      const result = await teacherService.findAll();

      expect(result).toEqual(teachers);
    });
  });

  describe('findById', () => {
    it('returns the teacher', async () => {
      const teacher = buildTeacher({ id: 3 });
      vi.spyOn(TeacherRepository.prototype, 'findById').mockResolvedValue(teacher);

      const result = await teacherService.findById(3);

      expect(result).toEqual(teacher);
    });

    it('throws a 404 when the teacher does not exist', async () => {
      vi.spyOn(TeacherRepository.prototype, 'findById').mockResolvedValue(null);

      await expect(teacherService.findById(99)).rejects.toMatchObject({
        statusCode: 404,
        message: 'Teacher not found',
      });
    });
  });
});
