import crypto from 'crypto';

export interface MetaOAuthState {
  organizationId: string;
  userId: string;
  returnTo: 'settings' | 'onboarding';
}

function getStateSecret(): string {
  const secret = process.env.JWT_ACCESS_SECRET?.trim();
  if (!secret || secret.length < 32) {
    throw new Error('JWT_ACCESS_SECRET requerido para OAuth de Meta');
  }
  return secret;
}

export function signMetaOAuthState(payload: MetaOAuthState): string {
  const data = JSON.stringify({
    ...payload,
    exp: Date.now() + 10 * 60 * 1000,
    nonce: crypto.randomBytes(8).toString('hex'),
  });
  const sig = crypto.createHmac('sha256', getStateSecret()).update(data).digest('base64url');
  return `${Buffer.from(data).toString('base64url')}.${sig}`;
}

export function verifyMetaOAuthState(state: string): MetaOAuthState | null {
  const [encoded, sig] = state.split('.');
  if (!encoded || !sig) return null;

  const data = Buffer.from(encoded, 'base64url').toString('utf8');
  const expected = crypto.createHmac('sha256', getStateSecret()).update(data).digest('base64url');
  const sigBuf = Buffer.from(sig);
  const expectedBuf = Buffer.from(expected);
  if (sigBuf.length !== expectedBuf.length || !crypto.timingSafeEqual(sigBuf, expectedBuf)) {
    return null;
  }

  try {
    const parsed = JSON.parse(data) as MetaOAuthState & { exp: number };
    if (!parsed.organizationId || !parsed.userId || parsed.exp < Date.now()) {
      return null;
    }
    return {
      organizationId: parsed.organizationId,
      userId: parsed.userId,
      returnTo: parsed.returnTo === 'onboarding' ? 'onboarding' : 'settings',
    };
  } catch {
    return null;
  }
}
