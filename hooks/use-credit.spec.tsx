import { beforeEach, describe, expect, it, vi } from 'vitest';
import { renderHook, waitFor } from '@testing-library/react';
import { SWRConfig } from 'swr';
import type { ReactNode } from 'react';

const fetchMock = vi.fn();

vi.stubGlobal('fetch', fetchMock);

const { useCredit, useCreditHistory, createTopup, CREDIT_PACKAGES } = await import('./use-credit');

const withFreshCache = ({ children }: { children: ReactNode }) => (
  <SWRConfig value={{ provider: () => new Map() }}>{children}</SWRConfig>
);

describe('useCredit', () => {
  beforeEach(() => {
    vi.resetAllMocks();
  });

  it('fetches balance from /api/credit', async () => {
    fetchMock.mockResolvedValueOnce({
      ok: true,
      json: async () => ({ success: true, data: { balance: 6 } }),
    });

    const { result } = renderHook(() => useCredit(), { wrapper: withFreshCache });

    await waitFor(() => expect(result.current.isLoading).toBe(false));

    expect(fetchMock).toHaveBeenCalledWith('/api/credit');
    expect(result.current.balance).toBe(6);
  });

  it('returns zero balance when request fails', async () => {
    fetchMock.mockResolvedValueOnce({
      ok: false,
      json: async () => ({ success: false, error: { message: 'Unauthorized' } }),
    });

    const { result } = renderHook(() => useCredit(), { wrapper: withFreshCache });

    await waitFor(() => expect(result.current.error).toBeDefined());

    expect(result.current.balance).toBe(0);
  });
});

describe('useCreditHistory', () => {
  beforeEach(() => {
    vi.resetAllMocks();
  });

  it('fetches history from /api/credit/history', async () => {
    const history = [
      { id: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', delta: 6, reason: 'topup', createdAt: '2026-01-01' },
      { id: 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb', delta: -1, reason: 'generate', createdAt: '2026-01-02' },
    ];
    fetchMock.mockResolvedValueOnce({
      ok: true,
      json: async () => ({ success: true, data: { history } }),
    });

    const { result } = renderHook(() => useCreditHistory(), { wrapper: withFreshCache });

    await waitFor(() => expect(result.current.isLoading).toBe(false));

    expect(fetchMock).toHaveBeenCalledWith('/api/credit/history');
    expect(result.current.history).toEqual(history);
  });

  it('returns empty history when request fails', async () => {
    fetchMock.mockResolvedValueOnce({
      ok: false,
      json: async () => ({ success: false, error: { message: 'Unauthorized' } }),
    });

    const { result } = renderHook(() => useCreditHistory(), { wrapper: withFreshCache });

    await waitFor(() => expect(result.current.error).toBeDefined());

    expect(result.current.history).toEqual([]);
  });
});

describe('CREDIT_PACKAGES', () => {
  it('exports at least one package with credits and amountIdr', () => {
    expect(Array.isArray(CREDIT_PACKAGES)).toBe(true);
    expect(CREDIT_PACKAGES.length).toBeGreaterThan(0);
    for (const pkg of CREDIT_PACKAGES) {
      expect(pkg.credits).toBeGreaterThan(0);
      expect(pkg.amountIdr).toBeGreaterThan(0);
      expect(typeof pkg.id).toBe('string');
    }
  });

  it('includes freshgrad package 5 credits for 25000', () => {
    const freshgrad = CREDIT_PACKAGES.find((p) => p.credits === 5);

    expect(freshgrad).toBeDefined();
    expect(freshgrad?.amountIdr).toBe(25000);
  });
});

describe('createTopup', () => {
  beforeEach(() => {
    vi.resetAllMocks();
  });

  it('sends POST to /api/topup and returns topup on success', async () => {
    const topup = {
      id: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
      invoiceId: 'inv_123',
      paymentUrl: 'https://pay.example.com',
      status: 'pending',
    };
    fetchMock.mockResolvedValueOnce({
      ok: true,
      json: async () => ({ success: true, data: { topup } }),
    });

    const result = await createTopup({ packageId: 'freshgrad', method: 'qris' });

    expect(result.success).toBe(true);
    if (result.success) expect(result.topup).toEqual(topup);
    expect(fetchMock).toHaveBeenCalledWith('/api/topup', expect.objectContaining({ method: 'POST' }));
    const [, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    const body = JSON.parse(init.body as string);
    expect(body.packageId).toBe('freshgrad');
    expect(body.method).toBe('qris');
  });

  it('returns fieldErrors on validation failure', async () => {
    fetchMock.mockResolvedValueOnce({
      ok: false,
      json: async () => ({
        success: false,
        error: { message: 'Invalid', details: { fieldErrors: { method: 'Required' } } },
      }),
    });

    const result = await createTopup({ packageId: 'freshgrad', method: 'qris' });

    expect(result.success).toBe(false);
    if (!result.success) expect(result.fieldErrors).toEqual({ method: 'Required' });
  });

  it('returns error message on failure', async () => {
    fetchMock.mockResolvedValueOnce({
      ok: false,
      json: async () => ({ success: false, error: { message: 'Insufficient' } }),
    });

    const result = await createTopup({ packageId: 'freshgrad', method: 'qris' });

    expect(result.success).toBe(false);
    if (!result.success) expect(result.error).toBe('Insufficient');
  });

  it('sends qris method', async () => {
    fetchMock.mockResolvedValueOnce({
      ok: true,
      json: async () => ({
        success: true,
        data: { topup: { id: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', method: 'qris' } },
      }),
    });

    const result = await createTopup({ packageId: 'freshgrad', method: 'qris' });

    expect(result.success).toBe(true);
    const [, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    const body = JSON.parse(init.body as string);

    expect(body.method).toBe('qris');
  });
});
