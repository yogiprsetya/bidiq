import { beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

const createTopupMock = vi.fn();

vi.mock('~/hooks/use-credit', async () => {
  const actual = await vi.importActual<typeof import('~/hooks/use-credit')>('~/hooks/use-credit');

  return { ...actual, createTopup: (...args: unknown[]) => createTopupMock(...args) };
});

const { TopupCard } = await import('./topup-card');

describe('TopupCard', () => {
  beforeEach(() => {
    cleanup();
    vi.resetAllMocks();
  });

  it('renders package info', () => {
    render(<TopupCard pkg={{ id: 'starter', credits: 6, amountIdr: 25000, label: 'Starter' }} />);

    expect(screen.getByText('Starter')).toBeDefined();
    expect(screen.getByText(/6 credit/)).toBeDefined();
    expect(screen.getByText(/25\.?000/)).toBeDefined();
  });

  it('renders method selector with qris, va, ewallet', () => {
    render(<TopupCard pkg={{ id: 'starter', credits: 6, amountIdr: 25000, label: 'Starter' }} />);

    expect(screen.getByRole('group', { name: /metode/i })).toBeDefined();
    expect(screen.getByRole('radio', { name: /qris/i })).toBeDefined();
    expect(screen.getByRole('radio', { name: /va/i })).toBeDefined();
    expect(screen.getByRole('radio', { name: /e-wallet/i })).toBeDefined();
  });

  it('defaults to qris selected', () => {
    render(<TopupCard pkg={{ id: 'starter', credits: 6, amountIdr: 25000, label: 'Starter' }} />);

    const qris = screen.getByRole('radio', { name: /qris/i }) as HTMLInputElement;

    expect(qris.checked).toBe(true);
  });

  it('calls createTopup with packageId and selected method on submit', async () => {
    const user = userEvent.setup();
    createTopupMock.mockResolvedValueOnce({
      success: true,
      topup: { paymentUrl: 'https://pay.example.com', qrPayload: 'qr-data' },
    });

    render(<TopupCard pkg={{ id: 'starter', credits: 6, amountIdr: 25000, label: 'Starter' }} />);

    await user.click(screen.getByRole('radio', { name: /va/i }));
    await user.click(screen.getByRole('button', { name: /bayar/i }));

    await waitFor(() => expect(createTopupMock).toHaveBeenCalledWith({ packageId: 'starter', method: 'va' }));
  });

  it('shows payment instructions after successful topup', async () => {
    const user = userEvent.setup();
    createTopupMock.mockResolvedValueOnce({
      success: true,
      topup: { paymentUrl: 'https://pay.example.com/inv_123', qrPayload: 'qr-payload-123' },
    });

    render(<TopupCard pkg={{ id: 'starter', credits: 6, amountIdr: 25000, label: 'Starter' }} />);

    await user.click(screen.getByRole('button', { name: /bayar/i }));

    await waitFor(() => expect(screen.getByText(/instruksi bayar/i)).toBeDefined());
    expect(screen.getByText('https://pay.example.com/inv_123')).toBeDefined();
  });

  it('shows error message when topup fails', async () => {
    const user = userEvent.setup();
    createTopupMock.mockResolvedValueOnce({ success: false, error: 'Gagal membuat tagihan' });

    render(<TopupCard pkg={{ id: 'starter', credits: 6, amountIdr: 25000, label: 'Starter' }} />);

    await user.click(screen.getByRole('button', { name: /bayar/i }));

    await waitFor(() => expect(screen.getByText('Gagal membuat tagihan')).toBeDefined());
  });

  it('disables button while submitting', async () => {
    const user = userEvent.setup();
    let resolve!: (v: unknown) => void;
    createTopupMock.mockReturnValueOnce(new Promise((r) => (resolve = r)));

    render(<TopupCard pkg={{ id: 'starter', credits: 6, amountIdr: 25000, label: 'Starter' }} />);

    await user.click(screen.getByRole('button', { name: /bayar/i }));

    expect(screen.getByRole('button', { name: /memproses/i })).toBeDefined();
    expect((screen.getByRole('button', { name: /memproses/i }) as HTMLButtonElement).disabled).toBe(true);

    resolve({ success: true, topup: { paymentUrl: 'https://pay.example.com' } });
    await waitFor(() => expect(screen.getByRole('button', { name: /bayar/i })).toBeDefined());
  });

  it('calls onSuccess callback after successful topup', async () => {
    const user = userEvent.setup();
    const onSuccess = vi.fn();
    createTopupMock.mockResolvedValueOnce({ success: true, topup: { paymentUrl: 'https://pay.example.com' } });

    render(
      <TopupCard pkg={{ id: 'starter', credits: 6, amountIdr: 25000, label: 'Starter' }} onSuccess={onSuccess} />
    );

    await user.click(screen.getByRole('button', { name: /bayar/i }));

    await waitFor(() => expect(onSuccess).toHaveBeenCalled());
  });
});
