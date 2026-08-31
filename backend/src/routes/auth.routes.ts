import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import { authController } from '../controllers/auth.controller';
import { validateBody } from '../middleware/validate';
import { loginSchema, registerSchema } from '../validators/auth.validator';
import { authenticate } from '../middleware/authenticate';

const router = Router();

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 20,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Demasiados intentos. Intenta de nuevo en 15 minutos.' },
});

router.post(
  '/register',
  authLimiter,
  validateBody(registerSchema),
  (req, res) => void authController.register(req, res),
);

router.post(
  '/login',
  authLimiter,
  validateBody(loginSchema),
  (req, res) => void authController.login(req, res),
);

router.post('/refresh', authLimiter, (req, res) => authController.refresh(req, res));

router.post('/logout', (req, res) => authController.logout(req, res));

router.get('/me', authenticate, (req, res) => authController.me(req, res));

export default router;
