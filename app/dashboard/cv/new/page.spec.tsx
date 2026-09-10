import { beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

const createCvMock = vi.fn();
const useCreditMock = vi.fn();
const pushMock = vi.fn();

vi.mock('~/hooks/use-cv', async () => {
  const actual = await vi.importActual<typeof import('~/hooks/use-cv')>('~/hooks/use-cv');

  return { ...actual, createCv: (...args: unknown[]) => createCvMock(...args) };
});

vi.mock('~/hooks/use-credit', () => ({
  useCredit: (...args: unknown[]) => useCreditMock(...args),
}));

vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: pushMock }),
}));

const NewCvPage = (await import('./page')).default;

describe('NewCvPage', () => {
  beforeEach(() => {
    cleanup();
    vi.resetAllMocks();
    useCreditMock.mockReturnValue({ balance: 5, isLoading: false });
  });

  it('renders heading and job form fields', () => {
    render(<NewCvPage />);

    expect(screen.getByRole('heading', { name: /buat cv/i })).toBeDefined();
    expect(screen.getByLabelText(/judul job/i)).toBeDefined();
    expect(screen.getByLabelText(/perusahaan/i)).toBeDefined();
    expect(screen.getByLabelText(/requirement/i)).toBeDefined();
  });

  it('shows remaining credit', () => {
    render(<NewCvPage />);

    expect(screen.getByText(/5 credit/i)).toBeDefined();
  });

  it('shows validation error without calling createCv when required fields empty', async () => {
    const user = userEvent.setup();

    render(<NewCvPage />);

    await user.click(screen.getByRole('button', { name: /buat/i }));

    expect(await screen.findByRole('alert')).toBeDefined();
    expect(createCvMock).not.toHaveBeenCalled();
  });

  it('creates cv and navigates to detail on success', async () => {
    const user = userEvent.setup();
    createCvMock.mockResolvedValueOnce({
      success: true,
      cv: { id: '33333333-3333-4333-8333-333333333333' },
    });

    render(<NewCvPage />);

    await user.type(screen.getByLabelText(/judul job/i), 'Frontend Engineer');
    await user.type(screen.getByLabelText(/perusahaan/i), 'Acme');
    await user.type(screen.getByLabelText(/requirement/i), 'React, TypeScript, 3y exp');
    await user.click(screen.getByRole('button', { name: /buat/i }));

    await waitFor(() => expect(createCvMock).toHaveBeenCalledTimes(1));
    expect(pushMock).toHaveBeenCalledWith('/dashboard/cv/33333333-3333-4333-8333-333333333333');
  });

  it('shows server error when create fails', async () => {
    const user = userEvent.setup();
    createCvMock.mockResolvedValueOnce({ success: false, error: 'Gagal membuat CV' });

    render(<NewCvPage />);

    await user.type(screen.getByLabelText(/judul job/i), 'Frontend Engineer');
    await user.type(screen.getByLabelText(/perusahaan/i), 'Acme');
    await user.type(screen.getByLabelText(/requirement/i), 'React');
    await user.click(screen.getByRole('button', { name: /buat/i }));

    expect(await screen.findByText(/gagal membuat cv/i)).toBeDefined();
    expect(pushMock).not.toHaveBeenCalled();
  });

  it('warns when credit habis', () => {
    useCreditMock.mockReturnValue({ balance: 0, isLoading: false });

    render(<NewCvPage />);

    expect(screen.getByText(/credit habis/i)).toBeDefined();
  });
});
