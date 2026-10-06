import { beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, render, screen } from '@testing-library/react';

const replaceMock = vi.fn();
const usePathnameMock = vi.hoisted(() => vi.fn());
const useProfileMock = vi.hoisted(() => vi.fn());

vi.mock('next/navigation', () => ({
  useRouter: () => ({ replace: replaceMock, push: vi.fn() }),
  usePathname: (...args: unknown[]) => usePathnameMock(...args),
}));

vi.mock('~/hooks/use-profile', () => ({
  useProfile: (...args: unknown[]) => useProfileMock(...args),
}));

const { ProfileGuard, PROFILE_GUARD_WHITELIST, hasSkippedOnboarding, markOnboardingSkipped } =
  await import('./profile-guard');

describe('ProfileGuard', () => {
  beforeEach(() => {
    cleanup();
    vi.clearAllMocks();
    window.sessionStorage.clear();
    usePathnameMock.mockReturnValue('/dashboard');
    useProfileMock.mockReturnValue({ profile: null, isLoading: true, error: undefined });
  });

  it('exposes the whitelist routes', () => {
    expect(PROFILE_GUARD_WHITELIST).toEqual([
      '/dashboard/onboarding',
      '/dashboard/profile',
      '/dashboard/profile/upload',
    ]);
  });

  it('renders children without redirect while loading', () => {
    useProfileMock.mockReturnValue({ profile: null, isLoading: true, error: undefined });
    usePathnameMock.mockReturnValue('/dashboard');

    render(
      <ProfileGuard>
        <p>dashboard content</p>
      </ProfileGuard>
    );

    expect(screen.getByText('dashboard content')).toBeDefined();
    expect(replaceMock).not.toHaveBeenCalled();
  });

  it('renders children without redirect when profile exists', () => {
    useProfileMock.mockReturnValue({
      profile: { fullName: 'Budi' },
      isLoading: false,
      error: undefined,
    });
    usePathnameMock.mockReturnValue('/dashboard');

    render(
      <ProfileGuard>
        <p>dashboard content</p>
      </ProfileGuard>
    );

    expect(screen.getByText('dashboard content')).toBeDefined();
    expect(replaceMock).not.toHaveBeenCalled();
  });

  it.each(['/dashboard/onboarding', '/dashboard/profile', '/dashboard/profile/upload'])(
    'does not redirect on whitelisted route %s when profile is null',
    (pathname) => {
      useProfileMock.mockReturnValue({ profile: null, isLoading: false, error: undefined });
      usePathnameMock.mockReturnValue(pathname);

      render(
        <ProfileGuard>
          <p>whitelisted content</p>
        </ProfileGuard>
      );

      expect(screen.getByText('whitelisted content')).toBeDefined();
      expect(replaceMock).not.toHaveBeenCalled();
    }
  );

  it.each(['/dashboard', '/dashboard/cv', '/dashboard/billing'])(
    'redirects to onboarding from %s when profile is null',
    (pathname) => {
      useProfileMock.mockReturnValue({ profile: null, isLoading: false, error: undefined });
      usePathnameMock.mockReturnValue(pathname);

      const { container } = render(
        <ProfileGuard>
          <p>protected content</p>
        </ProfileGuard>
      );

      expect(replaceMock).toHaveBeenCalledWith('/dashboard/onboarding');
      expect(container.firstChild).toBeNull();
    }
  );

  it('does not redirect when profile fetch errors', () => {
    useProfileMock.mockReturnValue({
      profile: null,
      isLoading: false,
      error: new Error('Gagal memuat'),
    });
    usePathnameMock.mockReturnValue('/dashboard');

    render(
      <ProfileGuard>
        <p>dashboard content</p>
      </ProfileGuard>
    );

    expect(screen.getByText('dashboard content')).toBeDefined();
    expect(replaceMock).not.toHaveBeenCalled();
  });

  it('does not redirect when onboarding was skipped this session', () => {
    markOnboardingSkipped();
    expect(hasSkippedOnboarding()).toBe(true);
    useProfileMock.mockReturnValue({ profile: null, isLoading: false, error: undefined });
    usePathnameMock.mockReturnValue('/dashboard');

    render(
      <ProfileGuard>
        <p>dashboard content</p>
      </ProfileGuard>
    );

    expect(screen.getByText('dashboard content')).toBeDefined();
    expect(replaceMock).not.toHaveBeenCalled();
  });
});
