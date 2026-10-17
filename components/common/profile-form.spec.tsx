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

  it('loads legacy string links as { link, label } rows', async () => {
    mockGet({
      userId: '11111111-1111-4111-8111-111111111111',
      fullName: 'Budi',
      contact: { links: ['https://www.github.com/budi'] },
    });

    renderForm();

    await waitFor(() => expect(screen.getByDisplayValue('https://www.github.com/budi')).toBeDefined());
    expect(screen.getByDisplayValue('github.com')).toBeDefined();
  });

  it('adds and removes links, hiding the add button at 3', async () => {
    mockGet(null);

    renderForm();

    const addButton = await screen.findByRole('button', { name: /tambah link/i });

    await userEvent.click(addButton);
    await userEvent.click(screen.getByRole('button', { name: /tambah link/i }));
    await userEvent.click(screen.getByRole('button', { name: /tambah link/i }));

    expect(screen.getAllByLabelText(/^url link/i)).toHaveLength(3);
    expect(screen.queryByRole('button', { name: /tambah link/i })).toBeNull();

    await userEvent.click(screen.getAllByRole('button', { name: /hapus link/i })[0]);

    expect(screen.getAllByLabelText(/^url link/i)).toHaveLength(2);
    expect(screen.getByRole('button', { name: /tambah link/i })).toBeDefined();
  });

  it('submits links as { link, label } and skips empty rows', async () => {
    mockGet(null);
    upsertProfileMock.mockResolvedValueOnce({ success: true, profile: {} });

    const { container } = renderForm();

    await userEvent.click(await screen.findByRole('button', { name: /tambah link/i }));
    await userEvent.type(screen.getByLabelText(/^label link/i), 'GitHub');
    await userEvent.type(screen.getByLabelText(/^url link/i), 'https://github.com/budi');
    await userEvent.click(screen.getByRole('button', { name: /tambah link/i }));
    await userEvent.click(container.querySelector('button[type="submit"]') as Element);

    await waitFor(() => expect(upsertProfileMock).toHaveBeenCalledTimes(1));
    expect(upsertProfileMock).toHaveBeenCalledWith(
      expect.objectContaining({
        contact: expect.objectContaining({ links: [{ link: 'https://github.com/budi', label: 'GitHub' }] }),
      })
    );
  });

  it('blocks submit when a link row is half filled', async () => {
    mockGet(null);

    const { container } = renderForm();

    await userEvent.click(await screen.findByRole('button', { name: /tambah link/i }));
    await userEvent.type(screen.getByLabelText(/^url link/i), 'https://github.com/budi');
    await userEvent.click(container.querySelector('button[type="submit"]') as Element);

    expect(await screen.findByText(/label wajib diisi/i)).toBeDefined();
    expect(upsertProfileMock).not.toHaveBeenCalled();
  });
});
