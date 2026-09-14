import { beforeEach, describe, expect, it, vi } from 'vitest';

const getTokenMock = vi.fn();
const nextResponseRedirectMock = vi.fn();
const nextResponseNextMock = vi.fn();

vi.mock('next-auth/jwt', () => ({
  getToken: (...args: unknown[]) => getTokenMock(...args),
}));

vi.mock('next/server', () => ({
  NextResponse: {
    redirect: (...args: unknown[]) => nextResponseRedirectMock(...args),
    next: (...args: unknown[]) => nextResponseNextMock(...args),
  },
}));

const { proxy } = await import('./proxy');

const createRequest = (pathname: string) =>
  ({
    nextUrl: {
      pathname,
      search: '',
    },
    url: 'http://localhost:3000',
  }) as never;

describe('proxy', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('redirects signed-in users from /signin to /dashboard', async () => {
    getTokenMock.mockResolvedValueOnce({ userId: 'user-1' });

    await proxy(createRequest('/signin'));

    expect(nextResponseRedirectMock).toHaveBeenCalledWith(new URL('http://localhost:3000/dashboard'));
  });

  it('lets guests stay on /signin when they have no session', async () => {
    getTokenMock.mockResolvedValueOnce(null);

    await proxy(createRequest('/signin'));

    expect(nextResponseNextMock).toHaveBeenCalled();
    expect(nextResponseRedirectMock).not.toHaveBeenCalled();
  });

  it('redirects unauthenticated users on /dashboard to /signin with callbackUrl', async () => {
    getTokenMock.mockResolvedValueOnce(null);

    await proxy(createRequest('/dashboard'));

    const expectedUrl = new URL('http://localhost:3000/signin');
    expectedUrl.searchParams.set('callbackUrl', '/dashboard');

    expect(nextResponseRedirectMock).toHaveBeenCalledWith(expectedUrl);
  });

  it('lets authenticated users access /dashboard', async () => {
    getTokenMock.mockResolvedValueOnce({ userId: 'user-1' });

    await proxy(createRequest('/dashboard'));

    expect(nextResponseNextMock).toHaveBeenCalled();
    expect(nextResponseRedirectMock).not.toHaveBeenCalled();
  });
});
