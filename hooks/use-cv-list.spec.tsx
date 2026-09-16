import { act, renderHook, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { SWRConfig } from 'swr';
import type { ReactNode } from 'react';

const fetchMock = vi.fn();

vi.stubGlobal('fetch', fetchMock);

const { useCvList } = await import('./use-cv-list');

const withFreshCache = ({ children }: { children: ReactNode }) => (
  <SWRConfig value={{ provider: () => new Map() }}>{children}</SWRConfig>
);

describe('useCvList', () => {
  beforeEach(() => {
    vi.resetAllMocks();
  });

  it('fetches cvs from /api/cv', async () => {
    const cvs = [
      {
        id: '33333333-3333-4333-8333-333333333333',
        jobTitle: 'Frontend Engineer',
        company: 'Acme',
        status: 'draft',
      },
      {
        id: '44444444-4444-4444-8444-444444444444',
        jobTitle: 'Backend Engineer',
        company: 'Beta',
        status: 'generated',
      },
    ];
    fetchMock.mockResolvedValueOnce({
      ok: true,
      json: async () => ({ success: true, data: { cvs } }),
    });

    const { result } = renderHook(() => useCvList(), { wrapper: withFreshCache });

    await waitFor(() => expect(result.current.isLoading).toBe(false));

    expect(fetchMock).toHaveBeenCalledWith('/api/cv');
    expect(result.current.cvs).toEqual(cvs);
  });

  it('fetches cvs with limit param when provided', async () => {
    const cvs = [
      {
        id: '33333333-3333-4333-8333-333333333333',
        jobTitle: 'Frontend Engineer',
        company: 'Acme',
        status: 'draft',
      },
    ];
    fetchMock.mockResolvedValueOnce({
      ok: true,
      json: async () => ({ success: true, data: { cvs } }),
    });

    const { result } = renderHook(() => useCvList({ limit: 3 }), { wrapper: withFreshCache });

    await waitFor(() => expect(result.current.isLoading).toBe(false));

    expect(fetchMock).toHaveBeenCalledWith('/api/cv?limit=3');
    expect(result.current.cvs).toEqual(cvs);
  });

  it('returns empty array when no cvs', async () => {
    fetchMock.mockResolvedValueOnce({
      ok: true,
      json: async () => ({ success: true, data: { cvs: [] } }),
    });

    const { result } = renderHook(() => useCvList(), { wrapper: withFreshCache });

    await waitFor(() => expect(result.current.isLoading).toBe(false));

    expect(result.current.cvs).toEqual([]);
  });

  it('exposes error when request fails', async () => {
    fetchMock.mockResolvedValueOnce({
      ok: false,
      json: async () => ({ success: false, error: { message: 'Unauthorized' } }),
    });

    const { result } = renderHook(() => useCvList(), { wrapper: withFreshCache });

    await waitFor(() => expect(result.current.error).toBeDefined());

    expect(result.current.cvs).toEqual([]);
  });

  it('exposes isLoading while fetching', async () => {
    fetchMock.mockReturnValueOnce(new Promise(() => {}));

    const { result } = renderHook(() => useCvList(), { wrapper: withFreshCache });

    expect(result.current.isLoading).toBe(true);
  });

  it('updateStatus patches /api/cv/:id, updates optimistically, and revalidates on success', async () => {
    const cvs = [
      {
        id: '33333333-3333-4333-8333-333333333333',
        jobTitle: 'Frontend Engineer',
        company: 'Acme',
        status: 'draft',
      },
    ];
    fetchMock.mockResolvedValueOnce({
      ok: true,
      json: async () => ({ success: true, data: { cvs } }),
    });

    const { result } = renderHook(() => useCvList(), { wrapper: withFreshCache });

    await waitFor(() => expect(result.current.isLoading).toBe(false));

    let resolvePatch!: (value: Response) => void;
    const patchPromise = new Promise<Response>((resolve) => {
      resolvePatch = resolve;
    });
    fetchMock.mockReturnValueOnce(patchPromise);

    let updatePromise!: Promise<unknown>;

    act(() => {
      updatePromise = result.current.updateStatus('33333333-3333-4333-8333-333333333333', 'applied');
    });

    await waitFor(() => expect(result.current.cvs[0].status).toBe('applied'));

    const [, init] = fetchMock.mock.calls[1] as [string, RequestInit];
    expect(init.method).toBe('PATCH');
    expect(JSON.parse(init.body as string)).toEqual({ status: 'applied' });

    const serverCv = { ...cvs[0], status: 'applied', updatedAt: '2026-09-09T00:00:00.000Z' };
    resolvePatch({
      ok: true,
      json: async () => ({ success: true, data: { cv: serverCv } }),
    } as Response);

    fetchMock.mockResolvedValueOnce({
      ok: true,
      json: async () => ({ success: true, data: { cvs: [serverCv] } }),
    });

    await act(async () => {
      await updatePromise;
    });

    await waitFor(() => expect(result.current.cvs[0].updatedAt).toBe('2026-09-09T00:00:00.000Z'));
    expect(fetchMock).toHaveBeenCalledTimes(3);
  });

  it('updateStatus rolls back optimistic change when patch fails', async () => {
    const cvs = [
      {
        id: '33333333-3333-4333-8333-333333333333',
        jobTitle: 'Frontend Engineer',
        company: 'Acme',
        status: 'draft',
      },
    ];
    fetchMock.mockResolvedValueOnce({
      ok: true,
      json: async () => ({ success: true, data: { cvs } }),
    });

    const { result } = renderHook(() => useCvList(), { wrapper: withFreshCache });

    await waitFor(() => expect(result.current.isLoading).toBe(false));

    fetchMock.mockResolvedValueOnce({
      ok: false,
      json: async () => ({ success: false, error: { message: 'CV not found' } }),
    });

    fetchMock.mockResolvedValueOnce({
      ok: true,
      json: async () => ({ success: true, data: { cvs } }),
    });

    await act(async () => {
      await expect(
        result.current.updateStatus('33333333-3333-4333-8333-333333333333', 'interview')
      ).rejects.toBeDefined();
    });

    expect(result.current.cvs[0].status).toBe('draft');
  });
});

const paginatedResponse = (cvs: unknown[], pagination?: { page: number; limit: number; hasNext: boolean }) =>
  ({
    ok: true,
    json: async () => ({ success: true, data: { cvs }, ...(pagination ? { meta: { pagination } } : {}) }),
  }) as unknown as Response;

describe('useCvList pagination', () => {
  beforeEach(() => {
    vi.resetAllMocks();
  });

  it('omits the page param for page 1', async () => {
    fetchMock.mockResolvedValueOnce(paginatedResponse([]));

    const { result } = renderHook(() => useCvList({ initialPage: 1, limit: 10 }), { wrapper: withFreshCache });

    await waitFor(() => expect(result.current.isLoading).toBe(false));

    expect(fetchMock).toHaveBeenCalledWith('/api/cv?limit=10');
  });

  it('fetches limit and page when page is above 1', async () => {
    fetchMock.mockResolvedValueOnce(paginatedResponse([]));

    const { result } = renderHook(() => useCvList({ limit: 10, initialPage: 2 }), { wrapper: withFreshCache });

    await waitFor(() => expect(result.current.isLoading).toBe(false));

    expect(fetchMock).toHaveBeenCalledWith('/api/cv?limit=10&page=2');
  });

  it('fetches page alone when no limit is given', async () => {
    fetchMock.mockResolvedValueOnce(paginatedResponse([]));

    const { result } = renderHook(() => useCvList({ initialPage: 3 }), { wrapper: withFreshCache });

    await waitFor(() => expect(result.current.isLoading).toBe(false));

    expect(fetchMock).toHaveBeenCalledWith('/api/cv?page=3');
  });

  it('defaults page to 1 and hasNext to false before data arrives', async () => {
    fetchMock.mockReturnValueOnce(new Promise(() => {}));

    const { result } = renderHook(() => useCvList(), { wrapper: withFreshCache });

    expect(result.current.page).toBe(1);
    expect(result.current.hasNext).toBe(false);
  });

  it('exposes page and hasNext from meta.pagination', async () => {
    fetchMock.mockResolvedValueOnce(paginatedResponse([], { page: 2, limit: 10, hasNext: true }));

    const { result } = renderHook(() => useCvList({ limit: 10, initialPage: 2 }), { wrapper: withFreshCache });

    await waitFor(() => expect(result.current.isLoading).toBe(false));

    expect(result.current.page).toBe(2);
    expect(result.current.hasNext).toBe(true);
  });

  it('exposes hasNext false on the last page', async () => {
    fetchMock.mockResolvedValueOnce(paginatedResponse([], { page: 3, limit: 10, hasNext: false }));

    const { result } = renderHook(() => useCvList({ limit: 10, initialPage: 3 }), { wrapper: withFreshCache });

    await waitFor(() => expect(result.current.isLoading).toBe(false));

    expect(result.current.hasNext).toBe(false);
  });

  it('keeps hasNext false when the response has no pagination meta', async () => {
    fetchMock.mockResolvedValueOnce(paginatedResponse([]));

    const { result } = renderHook(() => useCvList(), { wrapper: withFreshCache });

    await waitFor(() => expect(result.current.isLoading).toBe(false));

    expect(result.current.hasNext).toBe(false);
    expect(result.current.page).toBe(1);
  });

  it('goToPage fetches the requested page', async () => {
    fetchMock.mockResolvedValueOnce(paginatedResponse([], { page: 1, limit: 10, hasNext: true }));

    const { result } = renderHook(() => useCvList({ limit: 10 }), { wrapper: withFreshCache });

    await waitFor(() => expect(result.current.isLoading).toBe(false));

    fetchMock.mockResolvedValueOnce(paginatedResponse([], { page: 2, limit: 10, hasNext: false }));

    act(() => {
      result.current.goToPage(2);
    });

    await waitFor(() => expect(result.current.page).toBe(2));
    expect(fetchMock).toHaveBeenCalledWith('/api/cv?limit=10&page=2');
  });

  it('goToPage back to 1 drops the page param again', async () => {
    fetchMock.mockResolvedValueOnce(paginatedResponse([], { page: 2, limit: 10, hasNext: true }));

    const { result } = renderHook(() => useCvList({ limit: 10, initialPage: 2 }), { wrapper: withFreshCache });

    await waitFor(() => expect(result.current.isLoading).toBe(false));

    fetchMock.mockResolvedValueOnce(paginatedResponse([], { page: 1, limit: 10, hasNext: true }));

    act(() => {
      result.current.goToPage(1);
    });

    await waitFor(() => expect(result.current.page).toBe(1));
    expect(fetchMock).toHaveBeenCalledWith('/api/cv?limit=10');
  });

  it('keeps the previous page rendered while the next page loads', async () => {
    const cvs = [{ id: '33333333-3333-4333-8333-333333333333', jobTitle: 'A', company: 'Acme' }];

    fetchMock.mockResolvedValueOnce(paginatedResponse(cvs, { page: 1, limit: 10, hasNext: true }));

    const { result } = renderHook(() => useCvList({ limit: 10 }), { wrapper: withFreshCache });

    await waitFor(() => expect(result.current.cvs).toEqual(cvs));

    let resolveNext!: (value: Response) => void;
    fetchMock.mockReturnValueOnce(new Promise<Response>((resolve) => (resolveNext = resolve)));

    act(() => {
      result.current.goToPage(2);
    });

    // Still showing page 1 rather than an empty/skeleton state.
    expect(result.current.cvs).toEqual(cvs);

    resolveNext(paginatedResponse([], { page: 2, limit: 10, hasNext: false }));

    await waitFor(() => expect(result.current.cvs).toEqual([]));
  });

  it('flags isValidating while the next page loads and clears it after', async () => {
    fetchMock.mockResolvedValueOnce(paginatedResponse([], { page: 1, limit: 10, hasNext: true }));

    const { result } = renderHook(() => useCvList({ limit: 10 }), { wrapper: withFreshCache });

    await waitFor(() => expect(result.current.isValidating).toBe(false));

    let resolveNext!: (value: Response) => void;
    fetchMock.mockReturnValueOnce(new Promise<Response>((resolve) => (resolveNext = resolve)));

    act(() => {
      result.current.goToPage(2);
    });

    await waitFor(() => expect(result.current.isValidating).toBe(true));

    resolveNext(paginatedResponse([], { page: 2, limit: 10, hasNext: false }));

    await waitFor(() => expect(result.current.isValidating).toBe(false));
  });

  it('ignores goToPage values below 1', async () => {
    fetchMock.mockResolvedValueOnce(paginatedResponse([], { page: 1, limit: 10, hasNext: true }));

    const { result } = renderHook(() => useCvList({ limit: 10 }), { wrapper: withFreshCache });

    await waitFor(() => expect(result.current.isLoading).toBe(false));

    act(() => {
      result.current.goToPage(0);
    });

    expect(result.current.page).toBe(1);
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('updateStatus keeps the current page after revalidation', async () => {
    const cvs = [{ id: '33333333-3333-4333-8333-333333333333', jobTitle: 'A', company: 'Acme', status: 'draft' }];
    fetchMock.mockResolvedValueOnce(paginatedResponse(cvs, { page: 2, limit: 10, hasNext: true }));

    const { result } = renderHook(() => useCvList({ limit: 10, initialPage: 2 }), { wrapper: withFreshCache });

    await waitFor(() => expect(result.current.isLoading).toBe(false));

    fetchMock.mockResolvedValueOnce({
      ok: true,
      json: async () => ({ success: true, data: { cv: { ...cvs[0], status: 'applied' } } }),
    });
    fetchMock.mockResolvedValueOnce(
      paginatedResponse([{ ...cvs[0], status: 'applied' }], { page: 2, limit: 10, hasNext: true })
    );

    await act(async () => {
      await result.current.updateStatus('33333333-3333-4333-8333-333333333333', 'applied');
    });

    await waitFor(() => expect(result.current.cvs[0].status).toBe('applied'));

    expect(result.current.page).toBe(2);
    expect(fetchMock).toHaveBeenCalledWith('/api/cv?limit=10&page=2');
  });
});
