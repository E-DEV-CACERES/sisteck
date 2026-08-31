import bcrypt from 'bcryptjs';
import { userRepository } from './repositories/user.repository';
import { organizationRepository } from './repositories/organization.repository';
import { seedBrandForOrganization } from './repositories/brand.repository';
import { organizationAiRepository } from './repositories/organizationAi.repository';
import { validatePassword } from '../lib/password';
import { logger } from '../lib/logger';

const DEFAULT_DEV_ADMIN = {
  email: 'admin@sisteck.hn',
  password: 'Admin123!',
  name: 'Administrador',
  organizationName: 'Sistek Honduras',
} as const;

export interface DevAdminSeedResult {
  seeded: boolean;
  skipped: boolean;
  reason?: string;
  email?: string;
}

function isDevSeedEnabled(): boolean {
  if (process.env.NODE_ENV === 'production') return false;

  const flag = process.env.DEV_SEED_ADMIN?.trim().toLowerCase();
  if (flag === 'false' || flag === '0' || flag === 'no') return false;

  return true;
}

function getDevAdminConfig() {
  return {
    email: process.env.DEV_ADMIN_EMAIL?.trim() || DEFAULT_DEV_ADMIN.email,
    password: process.env.DEV_ADMIN_PASSWORD?.trim() || DEFAULT_DEV_ADMIN.password,
    name: process.env.DEV_ADMIN_NAME?.trim() || DEFAULT_DEV_ADMIN.name,
    organizationName: process.env.DEV_ADMIN_ORG_NAME?.trim() || DEFAULT_DEV_ADMIN.organizationName,
  };
}

export async function seedDevAdminIfNeeded(): Promise<DevAdminSeedResult> {
  if (!isDevSeedEnabled()) {
    return { seeded: false, skipped: true, reason: 'seed_disabled' };
  }

  const config = getDevAdminConfig();

  if (await userRepository.findByEmail(config.email)) {
    return { seeded: false, skipped: true, reason: 'user_exists', email: config.email };
  }

  const passwordError = validatePassword(config.password);
  if (passwordError) {
    logger.warn({ passwordError }, 'DEV_ADMIN_PASSWORD no cumple los requisitos; seed omitido');
    return { seeded: false, skipped: true, reason: 'invalid_password' };
  }

  const passwordHash = await bcrypt.hash(config.password, 12);
  const user = await userRepository.create(config.email, passwordHash, config.name);
  const org = await organizationRepository.create(config.organizationName);
  await organizationRepository.addMember(org.id, user.id, 'owner');

  try {
    await seedBrandForOrganization(org.id, org.name);
    await organizationAiRepository.ensureDefault(org.id);
  } catch {
    // no bloquear seed
  }

  logger.info(
    { email: config.email, organization: config.organizationName },
    'Usuario admin de desarrollo creado',
  );

  return { seeded: true, skipped: false, email: config.email };
}
