import { beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { SWRConfig } from 'swr';
import type { ReactNode } from 'react';

const fetchMock = vi.fn();

vi.stubGlobal('fetch', fetchMock);

const upsertProfileMock = vi.fn();

vi.mock('~/hooks/use-profile', async () => {
  const actual = await vi.importActual<typeof import('~/hooks/use-profile')>('~/hooks/use-profile');

  return { ...actual, upsertProfile: (...args: unknown[]) => upsertProfileMock(...args) };
});

const { ProfileForm } = await import('./profile-form');

const withFreshCache = ({ children }: { children: ReactNode }) => (
  <SWRConfig value={{ provider: () => new Map() }}>{children}</SWRConfig>
);

const mockGet = (profile: unknown) => {
  fetchMock.mockResolvedValueOnce({
    ok: true,
    json: async () => ({ success: true, data: { profile } }),
  });
};

const renderForm = () => render(withFreshCache({ children: <ProfileForm /> }));

describe('ProfileForm', () => {
  beforeEach(() => {
    cleanup();
    vi.resetAllMocks();
  });

  it('renders loading state while fetching', () => {
    fetchMock.mockReturnValueOnce(new Promise(() => {}));

    renderForm();

    expect(screen.getByTestId('profile-form-loading')).toBeDefined();
  });

  it('loads existing profile data into the form', async () => {
    mockGet({
      userId: '11111111-1111-4111-8111-111111111111',
      fullName: 'Budi Santoso',
      headline: 'Senior Engineer',
      summary: 'Experienced engineer',
      experience: [{ company: 'Acme', title: 'Engineer', start: '2022-01', end: '2023-01', bullets: ['Built X'] }],
      education: [{ school: 'UI', degree: 'S1 Ilmu Komputer', start: '2018' }],
      skills: ['React', 'TypeScript'],
      contact: { email: 'budi@example.com', phone: '0812', location: 'Jakarta', links: [] },
    });

    renderForm();

    await waitFor(() => expect(screen.getByDisplayValue('Budi Santoso')).toBeDefined());
    expect(screen.getByDisplayValue('Senior Engineer')).toBeDefined();
    expect(screen.getByDisplayValue('Experienced engineer')).toBeDefined();
    expect(screen.getByDisplayValue('Acme')).toBeDefined();
    expect(screen.getByDisplayValue('UI')).toBeDefined();
    expect(screen.getByDisplayValue('React, TypeScript')).toBeDefined();
    expect(screen.getByDisplayValue('budi@example.com')).toBeDefined();
  });

  it('renders empty form when no profile exists', async () => {
    mockGet(null);

    const { container } = renderForm();

    await waitFor(() => expect(container.querySelector('#fullName')).toBeDefined());
    expect(container.querySelector('#fullName')).toHaveValue('');
  });

  it('saves profile and shows success state', async () => {
    mockGet(null);
    upsertProfileMock.mockResolvedValueOnce({
      success: true,
      profile: { userId: '11111111-1111-4111-8111-111111111111', fullName: 'Budi' },
    });

    const { container } = renderForm();

    const fullName = await waitFor(() => {
      const el = container.querySelector('#fullName') as HTMLInputElement | null;
      if (!el) throw new Error('fullName not found');
      return el;
    });
    await userEvent.type(fullName, 'Budi Santoso');

    await userEvent.click(container.querySelector('button[type="submit"]') as Element);

    await waitFor(() => expect(upsertProfileMock).toHaveBeenCalledTimes(1));
    expect(upsertProfileMock).toHaveBeenCalledWith(expect.objectContaining({ fullName: 'Budi Santoso' }));
  });

  it('shows inline validation error when required experience field is empty', async () => {
    mockGet(null);

    const { container } = renderForm();

    await waitFor(() => expect(container.querySelector('#fullName')).toBeDefined());

    await userEvent.click(screen.getByRole('button', { name: /tambah pengalaman/i }));

    const company = await screen.findByLabelText(/perusahaan/i);
    await userEvent.click(container.querySelector('button[type="submit"]') as Element);

    await waitFor(() => expect(screen.getByText(/perusahaan wajib diisi/i)).toBeDefined());
    expect(company).toBeDefined();
  });

  it('shows inline error message when save fails', async () => {
    mockGet(null);
    upsertProfileMock.mockResolvedValueOnce({
      success: false,
      error: 'Invalid profile data',
      fieldErrors: { headline: 'Too long' },
    });

    const { container } = renderForm();

    await waitFor(() => expect(container.querySelector('#fullName')).toBeDefined());

    await userEvent.click(container.querySelector('button[type="submit"]') as Element);

    await waitFor(() => expect(screen.getByText('Invalid profile data')).toBeDefined());
    expect(screen.getByText('Too long')).toBeDefined();
  });
});
