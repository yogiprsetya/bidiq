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
    render(<TopupCard pkg={{ id: 'freshgrad', credits: 5, amountIdr: 25000, label: 'Freshgrad' }} />);

    expect(screen.getByText('Freshgrad')).toBeDefined();
    expect(screen.getByText(/5 credit/)).toBeDefined();
    expect(screen.getByText(/25\.?000/)).toBeDefined();
  });

  it('shows QRIS as the payment method', () => {
    render(<TopupCard pkg={{ id: 'freshgrad', credits: 5, amountIdr: 25000, label: 'Freshgrad' }} />);

    expect(screen.getByText(/qris/i)).toBeDefined();
  });

  it('calls createTopup with packageId and qris on submit', async () => {
    const user = userEvent.setup();
    createTopupMock.mockResolvedValueOnce({
      success: true,
      topup: { paymentUrl: 'https://pay.example.com', qrPayload: 'qr-data' },
    });

    render(<TopupCard pkg={{ id: 'freshgrad', credits: 5, amountIdr: 25000, label: 'Freshgrad' }} />);

    await user.click(screen.getByRole('button', { name: /bayar/i }));

    await waitFor(() => expect(createTopupMock).toHaveBeenCalledWith({ packageId: 'freshgrad', method: 'qris' }));
  });

  it('shows payment instructions after successful topup', async () => {
    const user = userEvent.setup();
    createTopupMock.mockResolvedValueOnce({
      success: true,
      topup: { paymentUrl: 'https://pay.example.com/inv_123', qrPayload: 'qr-payload-123' },
    });

    render(<TopupCard pkg={{ id: 'freshgrad', credits: 5, amountIdr: 25000, label: 'Freshgrad' }} />);

    await user.click(screen.getByRole('button', { name: /bayar/i }));

    await waitFor(() => expect(screen.getByText(/instruksi bayar/i)).toBeDefined());
    expect(screen.getByText('https://pay.example.com/inv_123')).toBeDefined();
  });

  it('shows topup details after successful topup', async () => {
    const user = userEvent.setup();
    createTopupMock.mockResolvedValueOnce({
      success: true,
      topup: {
        invoiceId: 'BIDIQ-FRESHGRAD-af1710f6-1789092244614',
        amountIdr: 25000,
        credits: 5,
        method: 'qris',
        status: 'pending',
        paymentUrl: 'https://pay.example.com/inv_123',
        qrPayload: 'https://pay.example.com/inv_123',
        createdAt: '2026-09-11T02:04:05.911Z',
      },
    });

    render(<TopupCard pkg={{ id: 'freshgrad', credits: 5, amountIdr: 25000, label: 'Freshgrad' }} />);

    await user.click(screen.getByRole('button', { name: /bayar/i }));

    await waitFor(() => expect(screen.getByText(/instruksi bayar/i)).toBeDefined());
    expect(screen.getByText('BIDIQ-FRESHGRAD-af1710f6-1789092244614')).toBeDefined();
    expect(screen.getAllByText(/25\.?000/).length).toBeGreaterThan(0);
    expect(screen.getByText('+5')).toBeDefined();
    expect(screen.getByText(/pending/i)).toBeDefined();
    expect(screen.getByRole('button', { name: /buka pembayaran/i })).toBeDefined();
    expect(screen.getByRole('button', { name: /salin link/i })).toBeDefined();
  });

  it('shows qr payload when it differs from payment url', async () => {
    const user = userEvent.setup();
    createTopupMock.mockResolvedValueOnce({
      success: true,
      topup: { paymentUrl: 'https://pay.example.com/inv_123', qrPayload: 'qr-payload-123' },
    });

    render(<TopupCard pkg={{ id: 'freshgrad', credits: 5, amountIdr: 25000, label: 'Freshgrad' }} />);

    await user.click(screen.getByRole('button', { name: /bayar/i }));

    await waitFor(() => expect(screen.getByText('qr-payload-123')).toBeDefined());
  });

  it('shows error message when topup fails', async () => {
    const user = userEvent.setup();
    createTopupMock.mockResolvedValueOnce({ success: false, error: 'Gagal membuat tagihan' });

    render(<TopupCard pkg={{ id: 'freshgrad', credits: 5, amountIdr: 25000, label: 'Freshgrad' }} />);

    await user.click(screen.getByRole('button', { name: /bayar/i }));

    await waitFor(() => expect(screen.getByText('Gagal membuat tagihan')).toBeDefined());
  });

  it('disables button while submitting', async () => {
    const user = userEvent.setup();
    let resolve!: (v: unknown) => void;
    createTopupMock.mockReturnValueOnce(new Promise((r) => (resolve = r)));

    render(<TopupCard pkg={{ id: 'freshgrad', credits: 5, amountIdr: 25000, label: 'Freshgrad' }} />);

    await user.click(screen.getByRole('button', { name: /bayar/i }));

    expect(screen.getByRole('button', { name: /memproses/i })).toBeDefined();
    expect((screen.getByRole('button', { name: /memproses/i }) as HTMLButtonElement).disabled).toBe(true);

    resolve({ success: true, topup: { paymentUrl: 'https://pay.example.com' } });
    await waitFor(() => expect(screen.getByRole('button', { name: 'Bayar' })).toBeDefined());
  });

  it('calls onSuccess callback after successful topup', async () => {
    const user = userEvent.setup();
    const onSuccess = vi.fn();
    createTopupMock.mockResolvedValueOnce({ success: true, topup: { paymentUrl: 'https://pay.example.com' } });

    render(
      <TopupCard
        pkg={{ id: 'freshgrad', credits: 5, amountIdr: 25000, label: 'Freshgrad' }}
        onSuccess={onSuccess}
      />
    );

    await user.click(screen.getByRole('button', { name: /bayar/i }));

    await waitFor(() => expect(onSuccess).toHaveBeenCalled());
  });
});
