import { beforeEach, describe, expect, it, vi } from 'vitest';
import { renderHook, waitFor } from '@testing-library/react';
import { SWRConfig } from 'swr';
import type { ReactNode } from 'react';

const fetchMock = vi.fn();

vi.stubGlobal('fetch', fetchMock);

const { useProfile, upsertProfile, isProfileComplete, isProfileEmpty } = await import('./use-profile');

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

describe('profile status helpers', () => {
  describe('isProfileEmpty', () => {
    it('returns true when profile is null or undefined', () => {
      expect(isProfileEmpty(null)).toBe(true);
      expect(isProfileEmpty(undefined)).toBe(true);
    });

    it('returns true when profile has only empty fields or whitespace', () => {
      expect(
        isProfileEmpty({
          fullName: '   ',
          headline: '',
          summary: '',
          experience: [],
          education: [],
          skills: [],
          contact: {},
        })
      ).toBe(true);
    });

    it('returns false when profile only has object links', () => {
      expect(isProfileEmpty({ contact: { links: [{ link: 'https://github.com/budi', label: 'GitHub' }] } })).toBe(
        false
      );
    });

    it('returns false when profile has fullName or other fields filled', () => {
      expect(isProfileEmpty({ fullName: 'Budi' })).toBe(false);
      expect(isProfileEmpty({ skills: ['TypeScript'] })).toBe(false);
      expect(
        isProfileEmpty({
          education: [
            {
              school: 'ITB',
              degree: 'S1',
              location: 'Bandung',
              start: '2020',
            },
          ],
        })
      ).toBe(false);
      expect(
        isProfileEmpty({
          experience: [
            {
              company: 'Tech Corp',
              title: 'Software Engineer',
              location: 'Jakarta',
              start: '2023',
              bullets: [],
            },
          ],
        })
      ).toBe(false);
    });
  });

  describe('isProfileComplete (fresh graduate friendly)', () => {
    it('returns false when profile is null or undefined', () => {
      expect(isProfileComplete(null)).toBe(false);
      expect(isProfileComplete(undefined)).toBe(false);
    });

    it('returns false when fullName is missing or empty whitespace', () => {
      expect(
        isProfileComplete({
          fullName: '  ',
          skills: ['React'],
        })
      ).toBe(false);
      expect(
        isProfileComplete({
          fullName: '',
          experience: [
            {
              company: 'Tech Corp',
              title: 'Dev',
              location: 'Jakarta',
              start: '2023',
              bullets: [],
            },
          ],
        })
      ).toBe(false);
    });

    it('returns false when fullName is present but no experience, education, or skills', () => {
      expect(
        isProfileComplete({
          fullName: 'Budi Fresh Graduate',
          headline: 'Junior Developer',
          experience: [],
          education: [],
          skills: [],
        })
      ).toBe(false);
    });

    it('returns true for experienced professionals (fullName + experience)', () => {
      expect(
        isProfileComplete({
          fullName: 'Budi Senior',
          experience: [
            {
              company: 'Tech Corp',
              title: 'Senior Engineer',
              location: 'Jakarta',
              start: '2020',
              bullets: [],
            },
          ],
          education: [],
          skills: [],
        })
      ).toBe(true);
    });

    it('returns true for fresh graduates with education (fullName + education, no experience)', () => {
      expect(
        isProfileComplete({
          fullName: 'Siti Fresh Graduate',
          experience: [],
          education: [
            {
              school: 'Universitas Indonesia',
              degree: 'S.Kom Ilmu Komputer',
              location: 'Depok',
              start: '2020',
              end: '2024',
            },
          ],
          skills: [],
        })
      ).toBe(true);
    });

    it('returns true for self-taught / career switchers with skills (fullName + skills, no experience/education)', () => {
      expect(
        isProfileComplete({
          fullName: 'Rudi Self Taught',
          experience: [],
          education: [],
          skills: ['JavaScript', 'Node.js', 'PostgreSQL'],
        })
      ).toBe(true);
    });
  });
});
