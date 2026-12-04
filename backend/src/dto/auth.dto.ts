import { z } from 'zod';

// Request body schemas: the controllers call Schema.parse(req.body), which throws a ZodError
// (turned into a 400 by the error middleware) when the body doesn't match.
// `error` is the message sent when the field is missing or isn't a string.
export const LoginSchema = z.object({
  email: z.string({ error: 'Email is required' }).email(),
  password: z.string({ error: 'Password is required' }).min(6),
});

export const RegisterSchema = z.object({
  email: z.string({ error: 'Email is required' }).email(),
  firstName: z.string({ error: 'First name is required' }).min(2).max(20),
  lastName: z.string({ error: 'Last name is required' }).min(2).max(20),
  password: z.string({ error: 'Password is required' }).min(8, 'Password must be at least 8 characters'),
});

export type LoginDto = z.infer<typeof LoginSchema>;
export type RegisterDto = z.infer<typeof RegisterSchema>;
