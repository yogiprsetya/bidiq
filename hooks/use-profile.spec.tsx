import { beforeEach, describe, expect, it, vi } from 'vitest';
import { renderHook, waitFor } from '@testing-library/react';
import { SWRConfig } from 'swr';
import type { ReactNode } from 'react';

const fetchMock = vi.fn();

vi.stubGlobal('fetch', fetchMock);

const { useProfile, upsertProfile } = await import('./use-profile');

const withFreshCache = ({ children }: { children: ReactNode }) => (
  <SWRConfig value={{ provider: () => new Map() }}>{children}</SWRConfig>
);

describe('useProfile', () => {
  beforeEach(() => {
    vi.resetAllMocks();
  });

  it('fetches profile from /api/profile', async () => {
    const profile = { userId: '11111111-1111-4111-8111-111111111111', fullName: 'Budi' };
    fetchMock.mockResolvedValueOnce({
      ok: true,
      json: async () => ({ success: true, data: { profile } }),
    });

    const { result } = renderHook(() => useProfile(), { wrapper: withFreshCache });

    await waitFor(() => expect(result.current.isLoading).toBe(false));

    expect(fetchMock).toHaveBeenCalledWith('/api/profile');
    expect(result.current.profile).toEqual(profile);
  });

  it('returns null when no profile exists', async () => {
    fetchMock.mockResolvedValueOnce({
      ok: true,
      json: async () => ({ success: true, data: { profile: null } }),
    });

    const { result } = renderHook(() => useProfile(), { wrapper: withFreshCache });

    await waitFor(() => expect(result.current.isLoading).toBe(false));

    expect(result.current.profile).toBeNull();
  });

  it('exposes error when request fails', async () => {
    fetchMock.mockResolvedValueOnce({
      ok: false,
      json: async () => ({ success: false, error: { message: 'Unauthorized' } }),
    });

    const { result } = renderHook(() => useProfile(), { wrapper: withFreshCache });

    await waitFor(() => expect(result.current.error).toBeDefined());

    expect(result.current.profile).toBeNull();
  });
});

describe('upsertProfile', () => {
  beforeEach(() => {
    vi.resetAllMocks();
  });

  it('sends PUT to /api/profile and returns profile on success', async () => {
    const inserted = { userId: '11111111-1111-4111-8111-111111111111', fullName: 'Budi' };
    fetchMock.mockResolvedValueOnce({
      ok: true,
      json: async () => ({ success: true, data: { profile: inserted } }),
    });

    const result = await upsertProfile({ fullName: 'Budi' });

    expect(result.success).toBe(true);
    expect(fetchMock).toHaveBeenCalledWith('/api/profile', expect.objectContaining({ method: 'PUT' }));
  });

  it('returns fieldErrors on validation failure', async () => {
    fetchMock.mockResolvedValueOnce({
      ok: false,
      json: async () => ({
        success: false,
        error: { message: 'Invalid profile data', details: { fieldErrors: { headline: 'Too long' } } },
      }),
    });

    const result = await upsertProfile({ headline: 'a'.repeat(256) });

    expect(result.success).toBe(false);
    if (!result.success) expect(result.fieldErrors).toEqual({ headline: 'Too long' });
  });
});
