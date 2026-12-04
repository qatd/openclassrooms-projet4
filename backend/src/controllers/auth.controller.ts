import { Request, Response } from 'express';
import { LoginSchema, RegisterSchema } from '../dto/auth.dto';
import { AuthService } from '../services/auth.service';

const authService = new AuthService();

export class AuthController {
  async login(req: Request, res: Response) {
    // Validates the body (400 if invalid) and returns it typed
    const { email, password } = LoginSchema.parse(req.body);

    const response = await authService.login(email, password);

    return res.status(200).json(response);
  }

  async register(req: Request, res: Response) {
    const data = RegisterSchema.parse(req.body);

    const response = await authService.register(data);

    return res.status(201).json(response);
  }
}
