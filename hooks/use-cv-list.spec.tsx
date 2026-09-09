import { beforeEach, describe, expect, it, vi } from 'vitest';
import { renderHook, waitFor } from '@testing-library/react';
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
      { id: 1, jobTitle: 'Frontend Engineer', company: 'Acme', status: 'draft' },
      { id: 2, jobTitle: 'Backend Engineer', company: 'Beta', status: 'generated' },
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
});
