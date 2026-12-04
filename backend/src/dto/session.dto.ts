import { z } from 'zod';

// Request body schemas, used by the session controller (see auth.dto.ts)
export const CreateSessionSchema = z.object({
  name: z.string({ error: 'Name is required' }).min(3).max(50),
  // min(1): an empty string is refused too, like a missing field
  date: z.string({ error: 'Date is required' }).min(1, 'Date is required'),
  description: z.string({ error: 'Description is required' }).min(1, 'Description is required').max(2500),
  teacherId: z.number({ error: 'Teacher ID is required' }),
});

export const UpdateSessionSchema = z.object({
  name: z.string().min(3).max(50).optional(),
  date: z.string().optional(),
  description: z.string().max(2500).optional(),
  teacherId: z.number().optional(),
});

export type CreateSessionDto = z.infer<typeof CreateSessionSchema>;
export type UpdateSessionDto = z.infer<typeof UpdateSessionSchema>;
