import { Request, Response } from 'express';
import {
  authService,
  setRefreshCookie,
  clearRefreshCookie,
  REFRESH_COOKIE_NAME,
} from '../services/auth.service';
import { INVALID_CREDENTIALS } from '../middleware/authenticate';
import type { LoginDto, RegisterDto } from '../models/auth.model';

export class AuthController {
  async register(req: Request, res: Response): Promise<void> {
    try {
      const dto = req.body as RegisterDto;
      const result = await authService.register(dto);
      setRefreshCookie(res, result.refreshToken);
      res.status(201).json(result.auth);
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Error al registrar';
      const status = message === 'No se pudo completar el registro' ? 409 : 400;
      res.status(status).json({ error: message });
    }
  }

  async login(req: Request, res: Response): Promise<void> {
    try {
      const dto = req.body as LoginDto;
      const result = await authService.login(dto);
      setRefreshCookie(res, result.refreshToken);
      res.json(result.auth);
    } catch (error) {
      const message = error instanceof Error ? error.message : INVALID_CREDENTIALS;
      res.status(401).json({ error: message });
    }
  }

  async refresh(req: Request, res: Response): Promise<void> {
    const token = req.cookies?.[REFRESH_COOKIE_NAME] as string | undefined;
    if (!token) {
      res.status(401).json({ error: 'Sesión expirada' });
      return;
    }

    const result = await authService.refresh(token);
    if (!result) {
      clearRefreshCookie(res);
      res.status(401).json({ error: 'Sesión expirada' });
      return;
    }

    setRefreshCookie(res, result.refreshToken);
    res.json(result.auth);
  }

  async logout(req: Request, res: Response): Promise<void> {
    const token = req.cookies?.[REFRESH_COOKIE_NAME] as string | undefined;
    await authService.logout(token);
    clearRefreshCookie(res);
    res.status(204).send();
  }

  me(req: Request, res: Response): void {
    if (!req.user) {
      res.status(401).json({ error: 'No autorizado' });
      return;
    }
    res.json({ user: req.user });
  }
}

export const authController = new AuthController();
