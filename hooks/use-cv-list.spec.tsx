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
