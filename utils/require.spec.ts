import { beforeEach, describe, expect, it, vi } from 'vitest';

const getServerSessionMock = vi.fn();

vi.mock('next-auth', () => ({
  default: vi.fn(),
  getServerSession: (...args: unknown[]) => getServerSessionMock(...args),
}));

vi.mock('next/navigation', () => ({
  redirect: vi.fn((url: string) => {
    throw new Error(`NEXT_REDIRECT:${url}`);
  }),
}));

const { requireUserId } = await import('./require');

describe('requireUserId', () => {
  beforeEach(() => {
    getServerSessionMock.mockReset();
  });

  it('returns userId when session exists', async () => {
    getServerSessionMock.mockResolvedValue({ user: { id: 42 } });

    const userId = await requireUserId();

    expect(userId).toBe(42);
  });

  it('redirects to /signin when session is missing', async () => {
    getServerSessionMock.mockResolvedValue(null);

    const redirect = vi.fn((url: string): never => {
      throw new Error(`REDIRECT:${url}`);
    });

    await expect(requireUserId({ redirect })).rejects.toThrow('REDIRECT:/signin');
    expect(redirect).toHaveBeenCalledWith('/signin');
  });

  it('redirects to /signin when session user id is missing', async () => {
    getServerSessionMock.mockResolvedValue({ user: { name: 'No Id' } });

    const redirect = vi.fn((url: string): never => {
      throw new Error(`REDIRECT:${url}`);
    });

    await expect(requireUserId({ redirect })).rejects.toThrow('REDIRECT:/signin');
    expect(redirect).toHaveBeenCalledWith('/signin');
  });

  it('passes authOptions to getServerSession', async () => {
    getServerSessionMock.mockResolvedValue({ user: { id: 7 } });

    await requireUserId();

    expect(getServerSessionMock).toHaveBeenCalledTimes(1);
    const options = getServerSessionMock.mock.calls[0][0];
    expect(options).toHaveProperty('providers');
    expect(options).toHaveProperty('adapter');
  });
});
