import { beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

const useCreditMock = vi.fn();
const useCreditHistoryMock = vi.fn();
const createTopupMock = vi.fn();

vi.mock('~/hooks/use-credit', async () => {
  const actual = await vi.importActual<typeof import('~/hooks/use-credit')>('~/hooks/use-credit');

  return {
    ...actual,
    useCredit: (...args: unknown[]) => useCreditMock(...args),
    useCreditHistory: (...args: unknown[]) => useCreditHistoryMock(...args),
    createTopup: (...args: unknown[]) => createTopupMock(...args),
  };
});

const BillingPage = (await import('./page')).default;

const mockCredit = (overrides: Record<string, unknown> = {}) => ({
  balance: 5,
  error: undefined,
  isLoading: false,
  mutate: vi.fn(),
  ...overrides,
});

const mockHistory = (overrides: Record<string, unknown> = {}) => ({
  history: [],
  error: undefined,
  isLoading: false,
  mutate: vi.fn(),
  ...overrides,
});

describe('BillingPage', () => {
  beforeEach(() => {
    cleanup();
    vi.resetAllMocks();
    useCreditMock.mockReturnValue(mockCredit());
    useCreditHistoryMock.mockReturnValue(mockHistory());
  });

  it('renders heading and description', () => {
    useCreditMock.mockReturnValue(mockCredit());

    render(<BillingPage />);

    expect(screen.getByRole('heading', { name: /billing/i })).toBeDefined();
    expect(screen.getAllByText(/pilih paket/i).length).toBeGreaterThan(0);
  });

  it('shows loading state while fetching credit', () => {
    useCreditMock.mockReturnValue(mockCredit({ isLoading: true, balance: 0 }));

    render(<BillingPage />);

    expect(screen.getByTestId('billing-loading')).toBeDefined();
  });

  it('shows credit balance', () => {
    useCreditMock.mockReturnValue(mockCredit({ balance: 12 }));

    render(<BillingPage />);

    expect(screen.getByTestId('credit-balance')).toBeDefined();
    expect(screen.getByTestId('credit-balance')).toHaveTextContent(/12/);
  });

  it('renders package cards', () => {
    useCreditMock.mockReturnValue(mockCredit());

    render(<BillingPage />);

    expect(screen.getByText('Freshgrad')).toBeDefined();
    expect(screen.getAllByText(/5 credit/).length).toBeGreaterThan(0);
  });

  it('renders history entries', () => {
    useCreditHistoryMock.mockReturnValue(
      mockHistory({
        history: [
          {
            id: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
            delta: 6,
            reason: 'topup',
            createdAt: '2026-01-01T00:00:00.000Z',
          },
          {
            id: 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb',
            delta: -1,
            reason: 'generate',
            createdAt: '2026-01-02T00:00:00.000Z',
          },
        ],
      })
    );

    render(<BillingPage />);

    expect(screen.getByTestId('credit-history')).toBeDefined();
    expect(screen.getAllByText(/topup/i).length).toBeGreaterThan(0);
    expect(screen.getAllByText(/generate/i).length).toBeGreaterThan(0);
  });

  it('shows empty history message when no history', () => {
    useCreditHistoryMock.mockReturnValue(mockHistory({ history: [] }));

    render(<BillingPage />);

    expect(screen.getByText(/belum ada histori/i)).toBeDefined();
  });

  it('refreshes credit after successful topup', async () => {
    const mutate = vi.fn();
    const mutateHistory = vi.fn();
    useCreditMock.mockReturnValue(mockCredit({ mutate }));
    useCreditHistoryMock.mockReturnValue(mockHistory({ mutate: mutateHistory }));
    createTopupMock.mockResolvedValueOnce({
      success: true,
      topup: { paymentUrl: 'https://pay.example.com', qrPayload: 'qr' },
    });

    const user = userEvent.setup();

    render(<BillingPage />);

    const payButtons = screen.getAllByRole('button', { name: /bayar/i });
    await user.click(payButtons[0]);

    await waitFor(() => expect(createTopupMock).toHaveBeenCalled());
    await waitFor(() => expect(mutate).toHaveBeenCalled());
    await waitFor(() => expect(mutateHistory).toHaveBeenCalled());
  });
});
