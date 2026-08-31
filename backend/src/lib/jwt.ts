import jwt, { type SignOptions } from 'jsonwebtoken';
import type { AuthUser } from '../models/auth.model';

interface AccessTokenPayload {
  sub: string;
  email: string;
  orgId: string;
  role: string;
}

function getAccessSecret(): string {
  const secret = process.env.JWT_ACCESS_SECRET?.trim();
  if (!secret || secret.length < 32) {
    throw new Error('JWT_ACCESS_SECRET debe tener al menos 32 caracteres');
  }
  return secret;
}

function getAccessExpiresIn(): string {
  return process.env.JWT_ACCESS_EXPIRES_IN?.trim() || '15m';
}

export function signAccessToken(user: AuthUser): { token: string; expiresIn: number } {
  const signOptions: SignOptions = {
    expiresIn: getAccessExpiresIn() as SignOptions['expiresIn'],
    algorithm: 'HS256',
  };
  const token = jwt.sign(
    {
      sub: user.id,
      email: user.email,
      orgId: user.organizationId,
      role: user.role,
    } satisfies AccessTokenPayload,
    getAccessSecret(),
    signOptions,
  );

  const decoded = jwt.decode(token) as { exp: number; iat: number } | null;
  const expiresIn = decoded ? decoded.exp - decoded.iat : 900;

  return { token, expiresIn };
}

export function verifyAccessToken(token: string): AccessTokenPayload {
  return jwt.verify(token, getAccessSecret(), { algorithms: ['HS256'] }) as AccessTokenPayload;
}

export function getRefreshExpiresMs(): number {
  const days = parseInt(process.env.JWT_REFRESH_EXPIRES_DAYS ?? '7', 10);
  return days * 24 * 60 * 60 * 1000;
}
