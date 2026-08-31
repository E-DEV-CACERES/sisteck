import fs from 'fs';
import path from 'path';
import { AppConfigResponse, AppConfigUpdate } from '../models/config.model';
import { getAIProviderInfo } from './ai.service';
import { restartSchedulerWorker } from './scheduler.worker';

const ENV_PATH = path.resolve(process.cwd(), '.env');

function readEnvFile(): string {
  if (!fs.existsSync(ENV_PATH)) {
    throw new Error(`Archivo .env no encontrado en ${ENV_PATH}`);
  }
  return fs.readFileSync(ENV_PATH, 'utf-8');
}

function getSchedulerCron(content: string): string {
  const match = content.match(/^SCHEDULER_CRON=(.*)$/m);
  return match?.[1]?.trim() || '* * * * *';
}

function setSchedulerCron(content: string, value: string): string {
  const pattern = /^(SCHEDULER_CRON=).*$/m;
  if (pattern.test(content)) {
    return content.replace(pattern, `$1${value}`);
  }
  return `${content.trimEnd()}\nSCHEDULER_CRON=${value}\n`;
}

export class ConfigService {
  get(): AppConfigResponse {
    const content = readEnvFile();
    const schedulerCron = getSchedulerCron(content);
    process.env.SCHEDULER_CRON = schedulerCron;
    const ai = getAIProviderInfo();

    return {
      config: { schedulerCron },
      status: {
        aiProvider: ai.provider,
        aiTextModel: ai.textModel,
        aiImageModel: ai.imageModel,
        metaConfigured: Boolean(
          process.env.META_PAGE_ACCESS_TOKEN?.trim() && process.env.META_PAGE_ID?.trim(),
        ),
        schedulerCron,
        platformKeysAvailable: ai.provider !== 'mock',
      },
    };
  }

  update(dto: AppConfigUpdate): AppConfigResponse {
    if (dto.schedulerCron === undefined) {
      return this.get();
    }

    let content = readEnvFile();
    const nextCron = dto.schedulerCron.trim() || '* * * * *';
    content = setSchedulerCron(content, nextCron);
    fs.writeFileSync(ENV_PATH, content, 'utf-8');
    process.env.SCHEDULER_CRON = nextCron;
    restartSchedulerWorker();
    return this.get();
  }
}

export const configService = new ConfigService();
