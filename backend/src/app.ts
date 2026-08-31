import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import cookieParser from 'cookie-parser';
import path from 'path';
import webhookRoutes from './routes/webhooks.routes';
import routes from './routes';
import { getImagesDir } from './utils/images';
import { requestLogger } from './middleware/requestLogger';
import { logger } from './lib/logger';
import { captureException } from './lib/sentry';

const app = express();

if (process.env.NODE_ENV === 'production') {
  app.set('trust proxy', 1);
}

app.use(helmet({
  crossOriginResourcePolicy: { policy: 'cross-origin' },
}));

app.use(cors({
  origin: process.env.FRONTEND_URL ?? 'http://localhost:5173',
  credentials: true,
}));

app.use(cookieParser());
app.use(requestLogger);

app.use('/api/webhooks', express.raw({ type: 'application/json' }), webhookRoutes);

app.use(express.json({ limit: '1mb' }));

getImagesDir();
app.use('/api/images', express.static(path.join(getImagesDir())));

app.use('/api', routes);

app.use((err: Error, req: express.Request, res: express.Response, _next: express.NextFunction) => {
  logger.error({ err, method: req.method, path: req.path }, 'Error no manejado');
  captureException(err, { method: req.method, path: req.path });
  const details = process.env.NODE_ENV === 'development' ? err.message : undefined;
  res.status(500).json({ error: 'Error interno del servidor', ...(details ? { details } : {}) });
});

export default app;
