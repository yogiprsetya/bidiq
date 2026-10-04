import { beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, render, screen } from '@testing-library/react';

const useCreditMock = vi.fn();
const useProfileMock = vi.fn();
const useCvListMock = vi.fn();

vi.mock('~/hooks/use-credit', () => ({
  useCredit: (...args: unknown[]) => useCreditMock(...args),
}));

vi.mock('~/hooks/use-profile', () => ({
  useProfile: (...args: unknown[]) => useProfileMock(...args),
}));

vi.mock('~/hooks/use-cv-list', () => ({
  useCvList: (...args: unknown[]) => useCvListMock(...args),
}));

const DashboardPage = (await import('./page')).default;

const mockCredit = (overrides: Record<string, unknown> = {}) => ({
  balance: 5,
  error: undefined,
  isLoading: false,
  mutate: vi.fn(),
  ...overrides,
});

const mockProfile = (overrides: Record<string, unknown> = {}) => {
  const profile = {
    userId: '11111111-1111-4111-8111-111111111111',
    fullName: 'Budi Santoso',
    headline: null,
    summary: null,
    experience: [{ company: 'Acme', title: 'Engineer', start: '2020', bullets: [] }],
    education: [],
    skills: [],
    contact: {},
  };

  const defaultValues = {
    profile,
    isProfileEmpty: false,
    isProfileComplete: true,
    error: undefined,
    isLoading: false,
    mutate: vi.fn(),
  };

  const combined = { ...defaultValues, ...overrides };
  if (overrides.profile !== undefined) {
    const prof = overrides.profile as typeof profile | null;
    if (prof === null) {
      combined.isProfileEmpty = true;
      combined.isProfileComplete = false;
    } else {
      const hasExp = (prof.experience ?? []).length > 0;
      const hasEdu = (prof.education ?? []).length > 0;
      const hasSkills = (prof.skills ?? []).length > 0;
      combined.isProfileComplete = !!prof.fullName && (hasExp || hasEdu || hasSkills);
      combined.isProfileEmpty = !prof.fullName && !hasExp && !hasEdu && !hasSkills;
    }
  }

  return { ...combined, ...overrides };
};

const mockCvList = (overrides: Record<string, unknown> = {}) => ({
  cvs: [],
  error: undefined,
  isLoading: false,
  mutate: vi.fn(),
  updateStatus: vi.fn(),
  ...overrides,
});

describe('DashboardPage', () => {
  beforeEach(() => {
    cleanup();
    vi.resetAllMocks();
    useCreditMock.mockReturnValue(mockCredit());
    useProfileMock.mockReturnValue(mockProfile());
    useCvListMock.mockReturnValue(mockCvList());
  });

  it('renders CTA to create tailored CV', () => {
    render(<DashboardPage />);

    const cta = screen.getByTestId('dashboard-cta');

    expect(cta).toBeDefined();
    expect(cta.getAttribute('href')).toBe('/dashboard/cv/new');
    expect(cta.textContent).toMatch(/buat cv tailored/i);
  });

  it('keeps CTA visible but routes to billing when credit is 0', () => {
    useCreditMock.mockReturnValue(mockCredit({ balance: 0 }));

    render(<DashboardPage />);

    const cta = screen.getByTestId('dashboard-cta');

    expect(cta).toBeDefined();
    expect(cta.getAttribute('href')).toBe('/dashboard/billing');
  });

  it('shows credit balance inline with link to billing', () => {
    useCreditMock.mockReturnValue(mockCredit({ balance: 5 }));

    render(<DashboardPage />);

    expect(screen.getByTestId('credit-balance')).toBeDefined();
    expect(screen.getByTestId('credit-balance')).toHaveTextContent(/5/);
    expect(screen.getByRole('link', { name: /billing|topup|lihat/i })).toBeDefined();
  });

  it('shows profile warning when fullName is missing', () => {
    useProfileMock.mockReturnValue(mockProfile({ profile: { fullName: null, experience: [] } }));

    render(<DashboardPage />);

    const warning = screen.getByTestId('profile-warning');

    // Points at upload, not the form: parsing an existing CV is the one-step
    // path, and the upload page links on to the form.
    expect(warning.getAttribute('href')).toBe('/dashboard/profile/upload');
    expect(screen.getByTestId('profile-warning-onboarding-link').getAttribute('href')).toBe(
      '/dashboard/onboarding'
    );
  });

  it('shows profile warning when experience is empty', () => {
    useProfileMock.mockReturnValue(mockProfile({ profile: { fullName: 'Budi', experience: [] } }));

    render(<DashboardPage />);

    expect(screen.getByTestId('profile-warning')).toBeDefined();
    expect(screen.getByTestId('profile-warning-card')).toBeDefined();
  });

  it('hides profile warning when profile has education instead of experience (fresh graduate)', () => {
    useProfileMock.mockReturnValue(
      mockProfile({
        profile: {
          fullName: 'Budi Freshgrad',
          experience: [],
          education: [{ institution: 'ITB', degree: 'S1', start: '2020', end: '2024' }],
        },
      })
    );

    render(<DashboardPage />);

    expect(screen.queryByTestId('profile-warning')).toBeNull();
    expect(screen.queryByTestId('profile-warning-card')).toBeNull();
  });

  it('hides profile warning when profile is complete', () => {
    render(<DashboardPage />);

    expect(screen.queryByTestId('profile-warning')).toBeNull();
    expect(screen.queryByTestId('profile-warning-card')).toBeNull();
  });

  it('shows profile-complete UI when profile is complete', () => {
    render(<DashboardPage />);

    const complete = screen.getByTestId('profile-complete');

    expect(complete.getAttribute('href')).toBe('/dashboard/profile');
    expect(complete.textContent).toMatch(/profil lengkap/i);
    expect(complete.textContent).toMatch(/Budi Santoso/);
  });

  it('shows real profile data in profile-complete UI', () => {
    useProfileMock.mockReturnValue(
      mockProfile({
        profile: {
          userId: '11111111-1111-4111-8111-111111111111',
          fullName: 'Budi Santoso',
          headline: 'Senior Frontend Engineer',
          experience: [
            { company: 'Acme', title: 'Engineer', start: '2020', bullets: [] },
            { company: 'Beta', title: 'Senior Engineer', start: '2022', bullets: [] },
          ],
          skills: ['React', 'TypeScript', 'Next.js'],
        },
      })
    );

    render(<DashboardPage />);

    expect(screen.getByText('Senior Frontend Engineer')).toBeDefined();
    expect(screen.getByText(/2 pengalaman/)).toBeDefined();
    expect(screen.getByText(/3 skill/)).toBeDefined();
  });

  it('marks complete profile with success badge', () => {
    render(<DashboardPage />);

    const badge = screen.getByText('Profil lengkap');

    expect(badge.className).toMatch(/bg-success/);
  });

  it('hides profile-complete UI when profile is incomplete', () => {
    useProfileMock.mockReturnValue(mockProfile({ profile: { fullName: null, experience: [] } }));

    render(<DashboardPage />);

    expect(screen.queryByTestId('profile-complete')).toBeNull();
  });

  it('hides profile-complete UI while profile is loading', () => {
    useProfileMock.mockReturnValue(mockProfile({ isLoading: true, profile: null }));

    render(<DashboardPage />);

    expect(screen.queryByTestId('profile-complete')).toBeNull();
  });

  it('hides profile-complete UI when profile fails to load', () => {
    useProfileMock.mockReturnValue(mockProfile({ error: new Error('Gagal'), profile: null }));

    render(<DashboardPage />);

    expect(screen.queryByTestId('profile-complete')).toBeNull();
  });

  it('shows loading skeleton while hooks are loading', () => {
    useCreditMock.mockReturnValue(mockCredit({ isLoading: true, balance: 0, credit: null }));
    useProfileMock.mockReturnValue(mockProfile({ isLoading: true, profile: null }));

    render(<DashboardPage />);

    expect(screen.getAllByTestId('dashboard-loading').length).toBeGreaterThan(0);
  });

  it('shows credit skeleton inline while credit loads, CTA stays visible', () => {
    useCreditMock.mockReturnValue(mockCredit({ isLoading: true, balance: 0, credit: null }));

    render(<DashboardPage />);

    expect(screen.getByTestId('dashboard-loading')).toBeDefined();
    expect(screen.getByTestId('dashboard-cta')).toBeDefined();
    expect(screen.queryByTestId('credit-balance')).toBeNull();
  });

  it('shows profile skeleton while profile loads', () => {
    useProfileMock.mockReturnValue(mockProfile({ isLoading: true, profile: null }));

    render(<DashboardPage />);

    expect(screen.getByTestId('dashboard-loading')).toBeDefined();
    expect(screen.queryByTestId('profile-warning')).toBeNull();
    expect(screen.queryByTestId('profile-complete')).toBeNull();
  });

  it('shows empty state with single CTA when no cvs', () => {
    useCvListMock.mockReturnValue(mockCvList({ cvs: [] }));

    render(<DashboardPage />);

    expect(screen.getByTestId('dashboard-empty')).toBeDefined();
    expect(screen.getByTestId('dashboard-empty').textContent).toMatch(/belum ada cv/i);
    expect(screen.queryByTestId('dashboard-recent')).toBeNull();
  });

  it('renders recent cvs from server-limited list', () => {
    const cv = (id: string, createdAt: string) => ({
      id,
      jobTitle: `Job ${id.slice(0, 1)}`,
      company: 'Acme',
      status: 'draft',
      createdAt,
    });

    useCvListMock.mockReturnValue(
      mockCvList({
        cvs: [
          cv('55555555-5555-4555-8555-555555555555', '2026-05-01T00:00:00.000Z'),
          cv('44444444-4444-4444-8444-444444444444', '2026-04-01T00:00:00.000Z'),
          cv('22222222-2222-4222-8222-222222222222', '2026-03-01T00:00:00.000Z'),
        ],
      })
    );

    render(<DashboardPage />);

    const section = screen.getByTestId('dashboard-recent');
    const items = section.querySelectorAll('[data-testid^="recent-cv-"]');

    expect(items.length).toBe(3);
    expect(screen.getByText('Job 5')).toBeDefined();
    expect(screen.getByText('Job 4')).toBeDefined();
    expect(screen.getByText('Job 2')).toBeDefined();
  });

  it('renders jobTitle, company, status badge, and download link per recent cv', () => {
    useCvListMock.mockReturnValue(
      mockCvList({
        cvs: [
          {
            id: '33333333-3333-4333-8333-333333333333',
            jobTitle: 'Frontend Engineer',
            company: 'Acme',
            status: 'applied',
            createdAt: '2026-01-01T00:00:00.000Z',
          },
        ],
      })
    );

    render(<DashboardPage />);

    expect(screen.getByText('Frontend Engineer')).toBeDefined();
    expect(screen.getByText('Acme')).toBeDefined();

    const badge = screen.getByTestId('cv-status-badge-33333333-3333-4333-8333-333333333333');

    expect(badge.textContent).toBe('applied');
    expect(badge.className).toMatch(/bg-info text-info-foreground/);

    const download = screen.getByRole('link', { name: /download/i });

    expect(download.getAttribute('href')).toBe('/dashboard/cv/33333333-3333-4333-8333-333333333333');
  });

  it('shows cv section skeleton while cv list is loading, CTA stays visible', () => {
    useCvListMock.mockReturnValue(mockCvList({ isLoading: true }));

    render(<DashboardPage />);

    expect(screen.getByTestId('dashboard-loading')).toBeDefined();
    expect(screen.getByTestId('dashboard-cta')).toBeDefined();
    expect(screen.queryByTestId('dashboard-recent')).toBeNull();
    expect(screen.queryByTestId('dashboard-empty')).toBeNull();
  });

  it('shows credit error with billing link, CTA stays visible', () => {
    useCreditMock.mockReturnValue(mockCredit({ error: new Error('Gagal'), balance: 0, credit: null }));

    render(<DashboardPage />);

    expect(screen.getByText(/gagal memuat credit/i)).toBeDefined();
    expect(screen.getByRole('link', { name: /topup|billing/i })).toBeDefined();
    expect(screen.getByTestId('dashboard-cta')).toBeDefined();
  });

  it('shows profile error with profile link', () => {
    useProfileMock.mockReturnValue(mockProfile({ error: new Error('Gagal'), profile: null }));

    render(<DashboardPage />);

    expect(screen.getByText(/gagal memuat profil/i)).toBeDefined();
    expect(screen.getByRole('link', { name: /profil/i })).toBeDefined();
    expect(screen.queryByTestId('profile-warning')).toBeNull();
  });

  it('shows cv error with link to cv list, without recent or empty state', () => {
    useCvListMock.mockReturnValue(mockCvList({ error: new Error('Gagal') }));

    render(<DashboardPage />);

    expect(screen.getByText(/gagal memuat daftar cv/i)).toBeDefined();
    expect(screen.getByRole('link', { name: /lihat semua cv|daftar cv/i })).toBeDefined();
    expect(screen.queryByTestId('dashboard-recent')).toBeNull();
    expect(screen.queryByTestId('dashboard-empty')).toBeNull();
  });

  it('keeps CTA and balance visible when cv section fails', () => {
    useCvListMock.mockReturnValue(mockCvList({ error: new Error('Gagal') }));

    render(<DashboardPage />);

    expect(screen.getByTestId('dashboard-cta')).toBeDefined();
    expect(screen.getByTestId('credit-balance')).toBeDefined();
  });
});
