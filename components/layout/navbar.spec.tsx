import { cleanup, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const signOutMock = vi.fn();

vi.mock('next-auth/react', () => ({
  useSession: () => ({
    data: {
      user: { name: 'Yogi Prasetya', email: 'yogi@example.com', image: 'https://example.com/avatar.png' },
    },
    status: 'authenticated',
  }),
  signOut: (...args: unknown[]) => signOutMock(...args),
}));

const usePathnameMock = vi.hoisted(() => vi.fn());

vi.mock('next/navigation', () => ({
  usePathname: (...args: unknown[]) => usePathnameMock(...args),
}));

const useCreditMock = vi.hoisted(() => vi.fn());

vi.mock('~/hooks/use-credit', () => ({
  useCredit: (...args: unknown[]) => useCreditMock(...args),
}));

const { Navbar } = await import('./navbar');

describe('Navbar', () => {
  beforeEach(() => {
    usePathnameMock.mockReset();
    usePathnameMock.mockReturnValue('/dashboard');
    useCreditMock.mockReset();
    useCreditMock.mockReturnValue({
      balance: 6,
      error: undefined,
      isLoading: false,
      mutate: vi.fn(),
    });
    signOutMock.mockReset();
  });

  afterEach(() => {
    cleanup();
  });

  it('renders logo linking to dashboard', () => {
    render(<Navbar />);

    const logo = screen.getByRole('link', { name: /bidiq/i });

    expect(logo.getAttribute('href')).toBe('/dashboard');
  });

  it('renders the brand wordmark as the logo mark', () => {
    render(<Navbar />);

    const logo = screen.getByRole('link', { name: /bidiq/i });

    expect(logo.querySelector('img')?.getAttribute('src')).toContain('/brand/bidiq-wordmark.svg');
  });

  it('renders Daftar CV nav link', () => {
    render(<Navbar />);

    const cvs = screen.getByRole('link', { name: 'Daftar CV' });

    expect(cvs.getAttribute('href')).toBe('/dashboard/cv');
  });

  it('renders Topup nav link', () => {
    render(<Navbar />);

    const topup = screen.getByRole('link', { name: 'Topup' });

    expect(topup.getAttribute('href')).toBe('/dashboard/billing');
  });

  it('shows credit balance from useCredit', async () => {
    const user = userEvent.setup();

    render(<Navbar />);

    await user.click(screen.getByRole('button', { name: /Yogi Prasetya/i }));

    expect(screen.getByText(/6 credit/i)).toBeDefined();
  });

  it('shows fallback text while credit is loading', async () => {
    const user = userEvent.setup();

    useCreditMock.mockReturnValue({
      balance: 0,
      error: undefined,
      isLoading: true,
      mutate: vi.fn(),
    });

    render(<Navbar />);

    await user.click(screen.getByRole('button', { name: /Yogi Prasetya/i }));

    expect(screen.getByText(/memuat credit/i)).toBeDefined();
  });

  it('opens avatar dropdown with credit, profile, and logout', async () => {
    const user = userEvent.setup();

    render(<Navbar />);

    await user.click(screen.getByRole('button', { name: /Yogi Prasetya/i }));

    expect(screen.getByText(/sisa credit/i)).toBeDefined();
    expect(screen.getByText(/6 credit/i)).toBeDefined();

    const profile = screen.getByRole('menuitem', { name: /profil/i });

    expect(profile.getAttribute('href')).toBe('/dashboard/profile');

    const logout = screen.getByRole('menuitem', { name: /keluar/i });

    expect(logout).toBeDefined();
  });

  it('marks the active nav link with aria-current', () => {
    usePathnameMock.mockReturnValue('/dashboard/cv');

    render(<Navbar />);

    expect(screen.getByRole('link', { name: 'Daftar CV' }).getAttribute('aria-current')).toBe('page');
  });

  it('calls signOut on logout click', async () => {
    const user = userEvent.setup();

    render(<Navbar />);

    await user.click(screen.getByRole('button', { name: /Yogi Prasetya/i }));
    await user.click(screen.getByRole('menuitem', { name: /keluar/i }));

    await waitFor(() => expect(signOutMock).toHaveBeenCalledTimes(1));
  });
});
