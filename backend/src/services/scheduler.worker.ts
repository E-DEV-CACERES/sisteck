import cron, { ScheduledTask } from 'node-cron';
import { scheduledRepository } from '../db/repositories/scheduled.repository';
import { ScheduledPost } from '../models/scheduled-post.model';
import { postsService } from './posts.service';
import { metaService } from './meta.service';
import { logger } from '../lib/logger';

let isProcessing = false;
let cronTask: ScheduledTask | null = null;

/**
 * Procesa un post programado: publica en Meta y actualiza estados en la base de datos.
 * Se expone para reutilizar desde el endpoint de publicación manual del scheduler.
 */
export async function processScheduledPost(scheduledId: string): Promise<void> {
  const scheduled = await scheduledRepository.findByIdGlobal(scheduledId);
  if (!scheduled || scheduled.status !== 'pending') return;

  const post = await postsService.findByIdGlobal(scheduled.postId);
  if (!post) {
    await scheduledRepository.updateStatus(scheduledId, 'failed', 'Post no encontrado');
    return;
  }

  await scheduledRepository.updateStatus(scheduledId, 'processing');

  const result = await metaService.publish(post, scheduled.platform, post.organizationId);

  if (result.success) {
    await scheduledRepository.updateStatus(scheduledId, 'published');
    await postsService.updateGlobal(post.id, {
      status: 'published',
      publishedAt: new Date().toISOString(),
      metaPostId: result.metaPostId,
    });
    logger.info({ postId: post.id, metaPostId: result.metaPostId }, 'Post publicado en Meta');
    return;
  }

  await scheduledRepository.updateStatus(scheduledId, 'failed', result.error);
  await postsService.updateGlobal(post.id, { status: 'failed' });
  logger.error({ postId: post.id, error: result.error }, 'Falló publicación en Meta');
}

async function tick(): Promise<void> {
  if (isProcessing) return;
  isProcessing = true;

  try {
    const duePosts: ScheduledPost[] = await scheduledRepository.findDuePending();
    for (const scheduled of duePosts) {
      await processScheduledPost(scheduled.id);
    }
  } finally {
    isProcessing = false;
  }
}

export function startSchedulerWorker(): void {
  const cronExpr = process.env.SCHEDULER_CRON ?? '* * * * *';

  cronTask?.stop();
  cronTask = cron.schedule(cronExpr, () => {
    tick().catch((error) => {
      logger.error({ err: error }, 'Error en scheduler worker');
    });
  });

  logger.info({ cron: cronExpr }, 'Scheduler activo');
}

export function restartSchedulerWorker(): void {
  startSchedulerWorker();
}
