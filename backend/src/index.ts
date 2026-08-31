import 'dotenv/config';
import app from './app';
import { initDatabase, usePostgres } from './db/connection';
import { seedDevAdminIfNeeded } from './db/seed-dev-admin';
import { ensureBrandsForOrganizations } from './db/repositories/brand.repository';
import { organizationRepository } from './db/repositories/organization.repository';
import { organizationAiRepository } from './db/repositories/organizationAi.repository';
import { startSchedulerWorker } from './services/scheduler.worker';
import { startEmailWorker } from './services/email.worker';
import { getAIProviderInfo } from './services/ai.service';
import { logger } from './lib/logger';
import { initSentry } from './lib/sentry';
import { setupGracefulShutdown } from './lib/shutdown';

const PORT = parseInt(process.env.PORT ?? '3001', 10);

async function main(): Promise<void> {
  initSentry();
  await initDatabase();
  await seedDevAdminIfNeeded();
  const organizations = await organizationRepository.findAll();
  await ensureBrandsForOrganizations(
    organizations.map((org) => ({ id: org.id, name: org.name })),
  );
  for (const org of organizations) {
    await organizationAiRepository.ensureDefault(org.id);
  }
  startSchedulerWorker();
  startEmailWorker();

  const server = app.listen(PORT, () => {
    const ai = getAIProviderInfo();
    logger.info(
      {
        port: PORT,
        database: usePostgres() ? 'postgresql' : 'sqlite',
        metaConfigured: Boolean(process.env.META_PAGE_ACCESS_TOKEN?.trim()),
        aiText: ai.provider === 'mock' ? 'mock' : `${ai.provider}/${ai.textModel}`,
        aiImage: ai.provider === 'mock' ? 'mock' : `${ai.provider}/${ai.imageModel}`,
      },
      'Sistek Honduras API iniciada',
    );
  });

  setupGracefulShutdown(server);

  server.on('error', (error: NodeJS.ErrnoException) => {
    if (error.code === 'EADDRINUSE') {
      logger.fatal({ port: PORT }, 'Puerto en uso — detén el otro proceso o cambia PORT');
    } else {
      logger.fatal({ err: error }, 'Error al iniciar el servidor');
    }
    process.exit(1);
  });
}

main().catch((error) => {
  logger.fatal({ err: error }, 'Error al iniciar el servidor');
  process.exit(1);
});
