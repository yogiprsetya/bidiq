import { describe, expect, it } from 'vitest';
import { authOptions } from './auth';

const USER_ID = '11111111-1111-4111-8111-111111111111';

describe('authOptions', () => {
  it('uses the Drizzle adapter', () => {
    expect(authOptions.adapter).toBeDefined();
    expect(typeof authOptions.adapter?.linkAccount).toBe('function');
    expect(typeof authOptions.adapter?.createUser).toBe('function');
    expect(typeof authOptions.adapter?.getUserByAccount).toBe('function');
  });

  it('keeps JWT session strategy', () => {
    expect(authOptions.session).toEqual({ strategy: 'jwt' });
  });

  it('exposes Google provider', () => {
    expect(authOptions.providers).toHaveLength(1);
    expect(authOptions.providers[0]).toMatchObject({
      id: 'google',
      name: 'Google',
      type: 'oauth',
    });
  });

  it('propagates userId from JWT token into session.user.id', async () => {
    const jwtCallback = authOptions.callbacks?.jwt;
    const sessionCallback = authOptions.callbacks?.session;
    expect(jwtCallback).toBeTypeOf('function');
    expect(sessionCallback).toBeTypeOf('function');

    const token = { userId: USER_ID, email: 'user@example.com' };
    const session = {
      user: { name: 'User', email: 'user@example.com' },
      expires: '2026-01-01T00:00:00.000Z',
    };

    const updatedSession = await sessionCallback?.({ session, token } as never);

    expect((updatedSession?.user as { id?: string }).id).toBe(USER_ID);
  });

  it('keeps userId on subsequent jwt invocations (no trigger)', async () => {
    const jwtCallback = authOptions.callbacks?.jwt;
    expect(jwtCallback).toBeTypeOf('function');

    const token = { userId: USER_ID, email: 'user@example.com' };
    const updated = await jwtCallback?.({ token } as never);

    expect((updated as { userId?: string }).userId).toBe(USER_ID);
  });
});
