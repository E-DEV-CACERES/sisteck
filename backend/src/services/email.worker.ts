import cron, { ScheduledTask } from 'node-cron';
import { organizationRepository } from '../db/repositories/organization.repository';
import { emailService } from './email.service';
import { logger } from '../lib/logger';

let cronTask: ScheduledTask | null = null;

async function sendTrialReminders(): Promise<void> {
  if (!emailService.isConfigured()) {
    return;
  }

  const due = await organizationRepository.findTrialRemindersDue(3);
  for (const item of due) {
    emailService.sendTrialEndingReminder({
      to: item.ownerEmail,
      organizationName: item.organizationName,
      trialEndsAt: item.trialEndsAt,
    });
    await organizationRepository.markTrialReminderSent(item.organizationId);
    logger.info(
      { organizationId: item.organizationId, to: item.ownerEmail },
      'Recordatorio de fin de prueba enviado',
    );
  }
}

export function startEmailWorker(): void {
  const cronExpr = process.env.EMAIL_CRON ?? '0 9 * * *';

  cronTask?.stop();
  cronTask = cron.schedule(cronExpr, () => {
    sendTrialReminders().catch((error) => {
      logger.error({ err: error }, 'Error en worker de emails');
    });
  });

  logger.info({ cron: cronExpr, configured: emailService.isConfigured() }, 'Worker de emails activo');
}
