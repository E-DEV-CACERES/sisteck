import type { Response } from 'express';
import { userRepository } from '../db/repositories/user.repository';
import { organizationRepository } from '../db/repositories/organization.repository';
import { refreshTokenRepository } from '../db/repositories/refreshToken.repository';
import { verifyPassword, validatePassword } from '../lib/password';
import { generateRefreshToken } from '../lib/tokens';
import { signAccessToken, getRefreshExpiresMs } from '../lib/jwt';
import { INVALID_CREDENTIALS } from '../middleware/authenticate';
import type { AuthResponse, AuthUser, LoginDto, RegisterDto } from '../models/auth.model';
import { seedBrandForOrganization } from '../db/repositories/brand.repository';
import { organizationAiRepository } from '../db/repositories/organizationAi.repository';
import { teamService } from './team.service';
import { emailService } from './email.service';
import bcrypt from 'bcryptjs';

export const REFRESH_COOKIE_NAME = 'sisteck_refresh';

const DUMMY_PASSWORD_HASH = bcrypt.hashSync('invalid-password-timing-mitigation', 12);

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

  return {
    auth: { accessToken: token, expiresIn, user },
    refreshToken,
  };
}

export class AuthService {
  async register(dto: RegisterDto): Promise<{ auth: AuthResponse; refreshToken: string }> {
    const passwordError = validatePassword(dto.password);
    if (passwordError) {
      throw new Error(passwordError);
    }

    if (await userRepository.findByEmail(dto.email)) {
      throw new Error('No se pudo completar el registro');
    }

    const passwordHash = await bcrypt.hash(dto.password, 12);
    const user = await userRepository.create(dto.email, passwordHash, dto.name);

    if (dto.inviteToken?.trim()) {
      const accepted = await teamService.acceptInvitation(user.id, dto.inviteToken.trim());
      const authUser = toAuthUser(
        user.id,
        user.email,
        user.name,
        accepted.organizationId,
        accepted.organizationName,
        accepted.role,
      );
      return issueTokens(authUser);
    }

    const orgName = dto.organizationName?.trim() || `${dto.name.trim()} — Organización`;
    const org = await organizationRepository.create(orgName);
    const member = await organizationRepository.addMember(org.id, user.id, 'owner');

    try {
      await seedBrandForOrganization(org.id, org.name);
      await organizationAiRepository.ensureDefault(org.id);
    } catch {
      // no bloquear registro
    }

    const authUser = toAuthUser(user.id, user.email, user.name, org.id, org.name, member.role);
    emailService.sendWelcome(user.email, user.name);
    return issueTokens(authUser);
  }

  async login(dto: LoginDto): Promise<{ auth: AuthResponse; refreshToken: string }> {
    const user = await userRepository.findByEmail(dto.email);
    const hash = user?.passwordHash ?? DUMMY_PASSWORD_HASH;
    const valid = await verifyPassword(dto.password, hash);

    if (!user || !valid) {
      throw new Error(INVALID_CREDENTIALS);
    }

    const membership = await organizationRepository.findPrimaryMembership(user.id);
    if (!membership) {
      throw new Error(INVALID_CREDENTIALS);
    }

    const authUser = toAuthUser(
      user.id,
      user.email,
      user.name,
      membership.organization.id,
      membership.organization.name,
      membership.role,
    );
    return issueTokens(authUser);
  }

  async refresh(refreshToken: string): Promise<{ auth: AuthResponse; refreshToken: string } | null> {
    const stored = await refreshTokenRepository.findValidByToken(refreshToken);
    if (!stored) return null;

    await refreshTokenRepository.revoke(stored.id);

    const user = await userRepository.findById(stored.user_id);
    if (!user) return null;

    const membership = await organizationRepository.findPrimaryMembership(user.id);
    if (!membership) return null;

    const authUser = toAuthUser(
      user.id,
      user.email,
      user.name,
      membership.organization.id,
      membership.organization.name,
      membership.role,
    );
    return issueTokens(authUser);
  }

  async logout(refreshToken?: string): Promise<void> {
    if (!refreshToken) return;
    const stored = await refreshTokenRepository.findValidByToken(refreshToken);
    if (stored) await refreshTokenRepository.revoke(stored.id);
  }

  async me(userId: string): Promise<AuthUser | null> {
    const user = await userRepository.findById(userId);
    if (!user) return null;
    const membership = await organizationRepository.findPrimaryMembership(user.id);
    if (!membership) return null;
    return toAuthUser(
      user.id,
      user.email,
      user.name,
      membership.organization.id,
      membership.organization.name,
      membership.role,
    );
  }
}

export function setRefreshCookie(res: Response, token: string): void {
  res.cookie(REFRESH_COOKIE_NAME, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'strict',
    path: '/api/auth',
    maxAge: getRefreshExpiresMs(),
  });
}

export function clearRefreshCookie(res: Response): void {
  res.clearCookie(REFRESH_COOKIE_NAME, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'strict',
    path: '/api/auth',
  });
}

export const authService = new AuthService();
