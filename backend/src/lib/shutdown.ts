import type { Server } from 'http';
import { logger } from './logger';
import { closeDatabase } from '../db/client';

let shuttingDown = false;

export function setupGracefulShutdown(server: Server): void {
  const shutdown = (signal: string) => {
    if (shuttingDown) {
      return;
    }
    shuttingDown = true;

    logger.info({ signal }, 'Señal de apagado recibida, cerrando servidor…');

    server.close(() => {
      void (async () => {
        try {
          await closeDatabase();
          logger.info('Base de datos cerrada');
        } catch (error) {
          logger.error({ err: error }, 'Error al cerrar base de datos');
        }
        logger.info('Servidor cerrado');
        process.exit(0);
      })();
    });

    setTimeout(() => {
      logger.error('Timeout de apagado — forzando salida');
      process.exit(1);
    }, 10_000);
  };

  process.on('SIGTERM', () => shutdown('SIGTERM'));
  process.on('SIGINT', () => shutdown('SIGINT'));
}
