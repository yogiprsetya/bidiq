import { beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, render, screen } from '@testing-library/react';

const replaceMock = vi.fn();
vi.mock('next/navigation', () => ({
  useRouter: () => ({
    replace: replaceMock,
    push: vi.fn(),
  }),
}));

const useProfileMock = vi.fn();
vi.mock('~/hooks/use-profile', () => ({
  useProfile: () => useProfileMock(),
}));

const OnboardingPage = (await import('./page')).default;

describe('OnboardingPage', () => {
  beforeEach(() => {
    cleanup();
    vi.clearAllMocks();
    window.sessionStorage.clear();
  });

  it('renders loading skeleton when profile is loading', () => {
    useProfileMock.mockReturnValue({
      profile: null,
      isLoading: true,
      isProfileComplete: false,
    });

    const { container } = render(<OnboardingPage />);
    expect(screen.queryByRole('heading', { name: /Mulai Buat Profil Pertamamu/i })).toBeNull();
    expect(container.querySelectorAll('[data-slot="skeleton"]').length).toBeGreaterThan(0);
  });

  it('redirects to /dashboard if profile is already complete', () => {
    useProfileMock.mockReturnValue({
      profile: { fullName: 'Budi Santoso', skills: ['React'] },
      isLoading: false,
      isProfileComplete: true,
    });

    const { container } = render(<OnboardingPage />);
    expect(replaceMock).toHaveBeenCalledWith('/dashboard');
    expect(container.firstChild).toBeNull();
  });

  it('renders 3 action options when profile is incomplete or empty', () => {
    useProfileMock.mockReturnValue({
      profile: null,
      isLoading: false,
      isProfileComplete: false,
    });

    render(<OnboardingPage />);

    // Header & Badge
    expect(screen.getByRole('heading', { name: /Mulai Buat Profil Pertamamu/i })).toBeDefined();
    expect(screen.getByText(/Langkah Awal/i)).toBeDefined();

    // Option 1: Upload CV
    const uploadLink = screen.getByTestId('onboarding-upload-link');
    expect(uploadLink).toBeDefined();
    expect(uploadLink.getAttribute('href')).toBe('/dashboard/profile/upload');
    expect(screen.getByText(/Unggah CV yang Ada/i)).toBeDefined();
    expect(screen.getByText(/Paling Cepat \(AI\)/i)).toBeDefined();

    // Option 2: Isi Manual
    const manualLink = screen.getByTestId('onboarding-manual-link');
    expect(manualLink).toBeDefined();
    expect(manualLink.getAttribute('href')).toBe('/dashboard/profile');
    expect(screen.getByText(/Isi Manual/i)).toBeDefined();

    // Option 3: Lewati Dulu
    const skipLink = screen.getByTestId('onboarding-skip-link');
    expect(skipLink).toBeDefined();
    expect(skipLink.getAttribute('href')).toBe('/dashboard');
    expect(screen.getByText(/Lewati dulu dan jelajahi dashboard/i)).toBeDefined();
  });
});
