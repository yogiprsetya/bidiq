import { cleanup, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const requireSessionMock = vi.fn();
const replaceMock = vi.fn();
const usePathnameMock = vi.hoisted(() => vi.fn());
const useProfileMock = vi.hoisted(() => vi.fn());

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
  useCredit: () => ({ balance: 6, error: undefined, isLoading: false, mutate: vi.fn() }),
}));

vi.mock('next/navigation', () => ({
  useRouter: () => ({ replace: replaceMock, push: vi.fn() }),
  usePathname: (...args: unknown[]) => usePathnameMock(...args),
}));

vi.mock('~/hooks/use-profile', () => ({
  useProfile: (...args: unknown[]) => useProfileMock(...args),
}));

const DashboardLayout = (await import('./layout')).default;

describe('DashboardLayout', () => {
  beforeEach(() => {
    cleanup();
    vi.clearAllMocks();
    requireSessionMock.mockReset();
    usePathnameMock.mockReturnValue('/dashboard');
    useProfileMock.mockReturnValue({
      profile: { fullName: 'Budi' },
      isLoading: false,
      error: undefined,
    });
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

  it('redirects to onboarding when profile is null on a protected route', async () => {
    requireSessionMock.mockResolvedValue({
      user: { id: '11111111-1111-4111-8111-111111111111', email: 'a@b.com' },
    });
    usePathnameMock.mockReturnValue('/dashboard');
    useProfileMock.mockReturnValue({ profile: null, isLoading: false, error: undefined });

    const ui = await DashboardLayout({ children: <div>child content</div>, params: Promise.resolve({}) });
    render(ui);

    expect(replaceMock).toHaveBeenCalledWith('/dashboard/onboarding');
    expect(screen.queryByText('child content')).toBeNull();
  });

  it('renders children without redirect when profile exists', async () => {
    requireSessionMock.mockResolvedValue({
      user: { id: '11111111-1111-4111-8111-111111111111', email: 'a@b.com' },
    });
    usePathnameMock.mockReturnValue('/dashboard');
    useProfileMock.mockReturnValue({
      profile: { fullName: 'Budi' },
      isLoading: false,
      error: undefined,
    });

    const ui = await DashboardLayout({ children: <div>child content</div>, params: Promise.resolve({}) });
    render(ui);

    expect(screen.getByText('child content')).toBeDefined();
    expect(replaceMock).not.toHaveBeenCalled();
  });

  it('does not redirect on a whitelisted route when profile is null', async () => {
    requireSessionMock.mockResolvedValue({
      user: { id: '11111111-1111-4111-8111-111111111111', email: 'a@b.com' },
    });
    usePathnameMock.mockReturnValue('/dashboard/onboarding');
    useProfileMock.mockReturnValue({ profile: null, isLoading: false, error: undefined });

    const ui = await DashboardLayout({ children: <div>onboarding content</div>, params: Promise.resolve({}) });
    render(ui);

    expect(screen.getByText('onboarding content')).toBeDefined();
    expect(replaceMock).not.toHaveBeenCalled();
  });
});
