import { beforeEach, describe, expect, it, vi } from 'vitest';
import { renderHook, waitFor } from '@testing-library/react';
import { SWRConfig } from 'swr';
import type { ReactNode } from 'react';

const fetchMock = vi.fn();

vi.stubGlobal('fetch', fetchMock);

const { useCv, createCv, generateCv, saveCvContent } = await import('./use-cv');

const withFreshCache = ({ children }: { children: ReactNode }) => (
  <SWRConfig value={{ provider: () => new Map() }}>{children}</SWRConfig>
);

const CV_ID = '33333333-3333-4333-8333-333333333333';

const cvRow = {
  id: CV_ID,
  userId: '11111111-1111-4111-8111-111111111111',
  jobTitle: 'Frontend Engineer',
  company: 'Acme',
  jobRequirement: 'React, TypeScript, 3y exp',
  status: 'draft',
  generatedContent: null,
};

describe('useCv', () => {
  beforeEach(() => {
    vi.resetAllMocks();
  });

  it('fetches cv from /api/cv/:id', async () => {
    fetchMock.mockResolvedValueOnce({
      ok: true,
      json: async () => ({ success: true, data: { cv: cvRow } }),
    });

    const { result } = renderHook(() => useCv(CV_ID), { wrapper: withFreshCache });

    await waitFor(() => expect(result.current.isLoading).toBe(false));

    expect(fetchMock).toHaveBeenCalledWith(`/api/cv/${CV_ID}`);
    expect(result.current.cv).toEqual(cvRow);
  });

  it('returns null when id is empty without fetching', async () => {
    const { result } = renderHook(() => useCv(''), { wrapper: withFreshCache });

    await waitFor(() => expect(result.current.isLoading).toBe(false));

    expect(fetchMock).not.toHaveBeenCalled();
    expect(result.current.cv).toBeNull();
  });

  it('exposes error when request fails', async () => {
    fetchMock.mockResolvedValueOnce({
      ok: false,
      json: async () => ({ success: false, error: { message: 'CV not found' } }),
    });

    const { result } = renderHook(() => useCv(CV_ID), { wrapper: withFreshCache });

    await waitFor(() => expect(result.current.error).toBeDefined());

    expect(result.current.cv).toBeNull();
  });
});

describe('createCv', () => {
  beforeEach(() => {
    vi.resetAllMocks();
  });

  it('sends POST to /api/cv and returns cv on success', async () => {
    fetchMock.mockResolvedValueOnce({
      ok: true,
      json: async () => ({ success: true, data: { cv: cvRow } }),
    });

    const result = await createCv({ jobTitle: 'Frontend Engineer', company: 'Acme', jobRequirement: 'React' });

    expect(result.success).toBe(true);
    expect(fetchMock).toHaveBeenCalledWith('/api/cv', expect.objectContaining({ method: 'POST' }));
  });

  it('returns fieldErrors on validation failure', async () => {
    fetchMock.mockResolvedValueOnce({
      ok: false,
      json: async () => ({
        success: false,
        error: { message: 'Invalid CV data', details: { fieldErrors: { jobTitle: 'Required' } } },
      }),
    });

    const result = await createCv({ jobTitle: '', company: 'Acme', jobRequirement: 'React' });

    expect(result.success).toBe(false);
    if (!result.success) expect(result.fieldErrors).toEqual({ jobTitle: 'Required' });
  });
});

describe('generateCv', () => {
  beforeEach(() => {
    vi.resetAllMocks();
  });

  it('sends POST to /api/cv/:id/generate and returns cv', async () => {
    const generated = {
      ...cvRow,
      status: 'generated',
      generatedContent: { summary: 'Hi', experience: [], skills: [] },
    };
    fetchMock.mockResolvedValueOnce({
      ok: true,
      json: async () => ({ success: true, data: { cv: generated } }),
    });

    const result = await generateCv(CV_ID);

    expect(result.success).toBe(true);
    expect(fetchMock).toHaveBeenCalledWith(
      `/api/cv/${CV_ID}/generate`,
      expect.objectContaining({ method: 'POST' })
    );
  });

  it('returns error on insufficient credit', async () => {
    fetchMock.mockResolvedValueOnce({
      ok: false,
      json: async () => ({ success: false, error: { message: 'Insufficient credit' } }),
    });

    const result = await generateCv(CV_ID);

    expect(result.success).toBe(false);
    if (!result.success) expect(result.error).toMatch(/credit/i);
  });
});

describe('saveCvContent', () => {
  beforeEach(() => {
    vi.resetAllMocks();
  });

  it('sends PATCH with generatedContent and returns cv', async () => {
    const content = { summary: 'Tailored summary', experience: [], skills: ['React'] };
    const updated = { ...cvRow, generatedContent: content };
    fetchMock.mockResolvedValueOnce({
      ok: true,
      json: async () => ({ success: true, data: { cv: updated } }),
    });

    const result = await saveCvContent(CV_ID, content);

    expect(result.success).toBe(true);
    expect(fetchMock).toHaveBeenCalledWith(`/api/cv/${CV_ID}`, expect.objectContaining({ method: 'PATCH' }));
    const [, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(JSON.parse(init.body as string)).toEqual({ generatedContent: content });
  });

  it('returns fieldErrors on invalid content', async () => {
    fetchMock.mockResolvedValueOnce({
      ok: false,
      json: async () => ({
        success: false,
        error: {
          message: 'Invalid CV data',
          details: { fieldErrors: { 'generatedContent.summary': 'Required' } },
        },
      }),
    });

    const result = await saveCvContent(CV_ID, { summary: '', experience: [], skills: [] });

    expect(result.success).toBe(false);
  });
});
