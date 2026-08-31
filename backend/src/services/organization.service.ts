import { organizationRepository } from '../db/repositories/organization.repository';
import { userRepository } from '../db/repositories/user.repository';
import type { OrganizationSummary } from '../db/repositories/organization.repository';
import type { AuthResponse, AuthUser } from '../models/auth.model';
import { signAccessToken, getRefreshExpiresMs } from '../lib/jwt';
import { generateRefreshToken } from '../lib/tokens';
import { refreshTokenRepository } from '../db/repositories/refreshToken.repository';

function toAuthUser(
  userId: string,
  email: string,
  name: string,
  organizationId: string,
  organizationName: string,
  role: AuthUser['role'],
): AuthUser {
  return { id: userId, email, name, organizationId, organizationName, role };
}

async function issueTokens(user: AuthUser): Promise<{ auth: AuthResponse; refreshToken: string }> {
  const { token, expiresIn } = signAccessToken(user);
  const refreshToken = generateRefreshToken();
  const expiresAt = new Date(Date.now() + getRefreshExpiresMs());
  await refreshTokenRepository.create(user.id, refreshToken, expiresAt);
  return { auth: { accessToken: token, expiresIn, user }, refreshToken };
}

export class OrganizationService {
  async listForUser(userId: string): Promise<OrganizationSummary[]> {
    return organizationRepository.findAllForUser(userId);
  }

  async switchOrganization(
    userId: string,
    organizationId: string,
  ): Promise<{ auth: AuthResponse; refreshToken: string } | null> {
    const user = await userRepository.findById(userId);
    if (!user) return null;

    const membership = await organizationRepository.findMembership(userId, organizationId);
    const org = await organizationRepository.findById(organizationId);
    if (!membership || !org) return null;

    const authUser = toAuthUser(user.id, user.email, user.name, org.id, org.name, membership.role);
    return issueTokens(authUser);
  }

  async completeOnboarding(userId: string, organizationId: string): Promise<boolean> {
    const membership = await organizationRepository.findMembership(userId, organizationId);
    if (!membership) return false;
    await organizationRepository.completeOnboarding(organizationId);
    return true;
  }

  async isOnboardingComplete(organizationId: string): Promise<boolean> {
    const org = await organizationRepository.findBillingById(organizationId);
    return org?.onboardingCompleted ?? false;
  }
}

export const organizationService = new OrganizationService();
