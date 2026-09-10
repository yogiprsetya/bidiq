import { render } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const requireSessionMock = vi.fn();

vi.mock('~/utils/server-auth', () => ({
  requireSession: (...args: unknown[]) => requireSessionMock(...args),
  requireUserId: (...args: unknown[]) => requireSessionMock(...args),
}));

vi.mock('next-auth/react', () => ({
  useSession: () => ({
    data: { user: { name: 'Test User', email: 'test@example.com' } },
    status: 'authenticated',
  }),
  signOut: vi.fn(),
  SessionProvider: ({ children }: { children: React.ReactNode }) => children,
}));

vi.mock('~/hooks/use-credit', () => ({
  useCredit: () => ({ balance: 6, history: [], error: undefined, isLoading: false, mutate: vi.fn() }),
}));

const DashboardLayout = (await import('./layout')).default;

describe('DashboardLayout', () => {
  beforeEach(() => {
    requireSessionMock.mockReset();
  });

  it('renders children when session exists', async () => {
    requireSessionMock.mockResolvedValue({
      user: { id: '11111111-1111-4111-8111-111111111111', email: 'a@b.com' },
    });

    const ui = await DashboardLayout({ children: <div>child content</div>, params: Promise.resolve({}) });
    const { getByText } = render(ui);

    expect(getByText('child content')).toBeDefined();
    expect(requireSessionMock).toHaveBeenCalledTimes(1);
  });

  it('redirects when session is missing', async () => {
    requireSessionMock.mockImplementation(() => {
      throw new Error('NEXT_REDIRECT:/signin');
    });

    await expect(DashboardLayout({ children: <div>child</div>, params: Promise.resolve({}) })).rejects.toThrow(
      'NEXT_REDIRECT:/signin'
    );
  });
});
