import 'dotenv/config';
import { initDatabase } from '../db/connection';
import { seedDevAdminIfNeeded } from '../db/seed-dev-admin';
import { logger } from '../lib/logger';

async function main(): Promise<void> {
  await initDatabase();
  const result = await seedDevAdminIfNeeded();

  if (result.seeded) {
    logger.info({ email: result.email }, 'Seed completado');
  } else if (result.reason === 'user_exists') {
    logger.info({ email: result.email }, 'El usuario admin ya existe; no se realizaron cambios');
  } else {
    logger.info({ reason: result.reason }, 'Seed omitido');
  }
}

main().catch((error) => {
  logger.fatal({ err: error }, 'Error al ejecutar seed de admin');
  process.exit(1);
});
