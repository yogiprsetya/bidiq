import { beforeEach, describe, expect, it, vi } from 'vitest';
import { act, renderHook, waitFor } from '@testing-library/react';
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
    expect(result.current.hasNext).toBe(false);
  });
});

const paginatedHistory = (history: unknown[], pagination?: { page: number; limit: number; hasNext: boolean }) =>
  ({
    ok: true,
    json: async () => ({ success: true, data: { history }, ...(pagination ? { meta: { pagination } } : {}) }),
  }) as unknown as Response;

describe('useCreditHistory pagination', () => {
  beforeEach(() => {
    vi.resetAllMocks();
  });

  it('omits the page param for page 1', async () => {
    fetchMock.mockResolvedValueOnce(paginatedHistory([]));

    const { result } = renderHook(() => useCreditHistory({ limit: 10, initialPage: 1 }), {
      wrapper: withFreshCache,
    });

    await waitFor(() => expect(result.current.isLoading).toBe(false));

    expect(fetchMock).toHaveBeenCalledWith('/api/credit/history?limit=10');
  });

  it('fetches limit and page when page is above 1', async () => {
    fetchMock.mockResolvedValueOnce(paginatedHistory([]));

    const { result } = renderHook(() => useCreditHistory({ limit: 10, initialPage: 2 }), {
      wrapper: withFreshCache,
    });

    await waitFor(() => expect(result.current.isLoading).toBe(false));

    expect(fetchMock).toHaveBeenCalledWith('/api/credit/history?limit=10&page=2');
  });

  it('defaults page to 1 and hasNext to false before data arrives', () => {
    fetchMock.mockReturnValueOnce(new Promise(() => {}));

    const { result } = renderHook(() => useCreditHistory(), { wrapper: withFreshCache });

    expect(result.current.page).toBe(1);
    expect(result.current.hasNext).toBe(false);
  });

  it('exposes page and hasNext from meta.pagination', async () => {
    fetchMock.mockResolvedValueOnce(paginatedHistory([], { page: 2, limit: 10, hasNext: true }));

    const { result } = renderHook(() => useCreditHistory({ limit: 10, initialPage: 2 }), {
      wrapper: withFreshCache,
    });

    await waitFor(() => expect(result.current.isLoading).toBe(false));

    expect(result.current.page).toBe(2);
    expect(result.current.hasNext).toBe(true);
  });

  it('keeps hasNext false when the response has no pagination meta', async () => {
    fetchMock.mockResolvedValueOnce(paginatedHistory([]));

    const { result } = renderHook(() => useCreditHistory(), { wrapper: withFreshCache });

    await waitFor(() => expect(result.current.isLoading).toBe(false));

    expect(result.current.hasNext).toBe(false);
  });

  it('goToPage fetches the requested page', async () => {
    fetchMock.mockResolvedValueOnce(paginatedHistory([], { page: 1, limit: 10, hasNext: true }));

    const { result } = renderHook(() => useCreditHistory({ limit: 10 }), { wrapper: withFreshCache });

    await waitFor(() => expect(result.current.isLoading).toBe(false));

    fetchMock.mockResolvedValueOnce(paginatedHistory([], { page: 2, limit: 10, hasNext: false }));

    act(() => {
      result.current.goToPage(2);
    });

    await waitFor(() => expect(result.current.page).toBe(2));
    expect(fetchMock).toHaveBeenCalledWith('/api/credit/history?limit=10&page=2');
  });

  it('ignores a page below 1', async () => {
    fetchMock.mockResolvedValueOnce(paginatedHistory([]));

    const { result } = renderHook(() => useCreditHistory(), { wrapper: withFreshCache });

    await waitFor(() => expect(result.current.isLoading).toBe(false));

    act(() => {
      result.current.goToPage(0);
    });

    expect(result.current.page).toBe(1);
  });

  it('refreshFirstPage returns to page 1 and revalidates it', async () => {
    fetchMock.mockResolvedValueOnce(paginatedHistory([], { page: 1, limit: 10, hasNext: true }));

    const { result } = renderHook(() => useCreditHistory({ limit: 10 }), { wrapper: withFreshCache });

    await waitFor(() => expect(result.current.isLoading).toBe(false));
    expect(fetchMock).toHaveBeenCalledWith('/api/credit/history?limit=10');

    fetchMock.mockResolvedValueOnce(paginatedHistory([], { page: 2, limit: 10, hasNext: false }));

    act(() => {
      result.current.goToPage(2);
    });

    await waitFor(() => expect(result.current.page).toBe(2));

    // Any further fetch resolves to the refreshed first page.
    fetchMock.mockResolvedValue(paginatedHistory([], { page: 1, limit: 10, hasNext: true }));

    await act(async () => {
      await result.current.refreshFirstPage();
    });

    // The page-1 key is what gets refetched, so a new ledger entry shows up
    // even though the user was browsing page 2.
    expect(result.current.page).toBe(1);
    expect(fetchMock).toHaveBeenLastCalledWith('/api/credit/history?limit=10');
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
