import { beforeEach, describe, expect, it, vi } from 'vitest';

const fetchMock = vi.fn();

vi.stubGlobal('fetch', fetchMock);

const {
  httpClient,
  swrFetcher,
  swrEnvelopeFetcher,
  toActionFailure,
  getErrorMessage,
  getFieldErrors,
  isHttpError,
  createHttpError,
} = await import('./http-client');

import type { HttpError } from './http-client';

describe('httpClient', () => {
  beforeEach(() => {
    vi.resetAllMocks();
  });

  it('get unwraps data and calls fetch with single arg when no init', async () => {
    fetchMock.mockResolvedValueOnce({
      ok: true,
      json: async () => ({ success: true, data: { balance: 6 } }),
    });

    const result = await httpClient.get<{ balance: number }>('/api/credit');

    expect(fetchMock).toHaveBeenCalledWith('/api/credit');
    expect(result).toEqual({ balance: 6 });
  });

  it('post sends JSON body with content-type', async () => {
    fetchMock.mockResolvedValueOnce({
      ok: true,
      json: async () => ({ success: true, data: { cv: { id: '1' } } }),
    });

    const result = await httpClient.post<{ cv: { id: string } }>('/api/cv', { jobTitle: 'FE' });

    expect(fetchMock).toHaveBeenCalledWith('/api/cv', expect.objectContaining({ method: 'POST' }));
    const [, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(init.headers).toMatchObject({ 'Content-Type': 'application/json' });
    expect(JSON.parse(init.body as string)).toEqual({ jobTitle: 'FE' });
    expect(result).toEqual({ cv: { id: '1' } });
  });

  it('put and patch send JSON body', async () => {
    fetchMock.mockResolvedValueOnce({ ok: true, json: async () => ({ success: true, data: { a: 1 } }) });

    await httpClient.put('/api/profile', { fullName: 'Budi' });

    expect(fetchMock).toHaveBeenCalledWith('/api/profile', expect.objectContaining({ method: 'PUT' }));

    fetchMock.mockResolvedValueOnce({ ok: true, json: async () => ({ success: true, data: { b: 2 } }) });

    await httpClient.patch('/api/cv/1', { status: 'applied' });

    expect(fetchMock).toHaveBeenCalledWith('/api/cv/1', expect.objectContaining({ method: 'PATCH' }));
  });

  it('delete sends DELETE method', async () => {
    fetchMock.mockResolvedValueOnce({ ok: true, json: async () => ({ success: true, data: {} }) });

    await httpClient.delete('/api/cv/1');

    expect(fetchMock).toHaveBeenCalledWith('/api/cv/1', expect.objectContaining({ method: 'DELETE' }));
  });

  it('upload sends FormData without json content-type', async () => {
    fetchMock.mockResolvedValueOnce({
      ok: true,
      json: async () => ({ success: true, data: { profile: { fullName: 'Budi' } } }),
    });

    const form = new FormData();
    form.set('file', new File(['x'], 'cv.pdf', { type: 'application/pdf' }));

    const result = await httpClient.upload<{ profile: { fullName: string } }>('/api/profile/parse', form);

    expect(fetchMock).toHaveBeenCalledWith('/api/profile/parse', expect.objectContaining({ method: 'POST' }));
    const [, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(init.body).toBe(form);
    expect(result).toEqual({ profile: { fullName: 'Budi' } });
  });

  it('throws HttpError with code, status, and fieldErrors on failure', async () => {
    fetchMock.mockResolvedValueOnce({
      ok: false,
      status: 400,
      json: async () => ({
        success: false,
        error: {
          code: 'VALIDATION_ERROR',
          message: 'Invalid',
          details: { fieldErrors: { jobTitle: 'Required' } },
        },
      }),
    });

    const error = (await httpClient.post('/api/cv', {}).catch((err) => err)) as HttpError;

    expect(isHttpError(error)).toBe(true);
    expect(error.message).toBe('Invalid');
    expect(error.code).toBe('VALIDATION_ERROR');
    expect(error.status).toBe(400);
    expect(error.fieldErrors).toEqual({ jobTitle: 'Required' });
  });

  it('swrFetcher delegates to get with single-arg fetch', async () => {
    fetchMock.mockResolvedValueOnce({
      ok: true,
      json: async () => ({ success: true, data: { cvs: [] } }),
    });

    const result = await swrFetcher<{ cvs: unknown[] }>('/api/cv');

    expect(fetchMock).toHaveBeenCalledWith('/api/cv');
    expect(result).toEqual({ cvs: [] });
  });

  it('swrFetcher drops meta', async () => {
    fetchMock.mockResolvedValueOnce({
      ok: true,
      json: async () => ({
        success: true,
        data: { cvs: [] },
        meta: { pagination: { page: 2, limit: 10, hasNext: true } },
      }),
    });

    const result = await swrFetcher<{ cvs: unknown[] }>('/api/cv');

    expect(result).toEqual({ cvs: [] });
  });

  it('swrEnvelopeFetcher keeps data and meta.pagination', async () => {
    fetchMock.mockResolvedValueOnce({
      ok: true,
      json: async () => ({
        success: true,
        data: { cvs: [] },
        meta: { timestamp: '2026-09-16T00:00:00.000Z', pagination: { page: 2, limit: 10, hasNext: true } },
      }),
    });

    const result = await swrEnvelopeFetcher<{ cvs: unknown[] }>('/api/cv?limit=10&page=2');

    expect(fetchMock).toHaveBeenCalledWith('/api/cv?limit=10&page=2');
    expect(result.data).toEqual({ cvs: [] });
    expect(result.meta?.pagination).toEqual({ page: 2, limit: 10, hasNext: true });
  });

  it('swrEnvelopeFetcher omits meta when the response has none', async () => {
    fetchMock.mockResolvedValueOnce({
      ok: true,
      json: async () => ({ success: true, data: { cvs: [] } }),
    });

    const result = await swrEnvelopeFetcher<{ cvs: unknown[] }>('/api/cv');

    expect(result.data).toEqual({ cvs: [] });
    expect(result.meta).toBeUndefined();
  });

  it('swrEnvelopeFetcher throws HttpError on failure', async () => {
    fetchMock.mockResolvedValueOnce({
      ok: false,
      status: 400,
      json: async () => ({
        success: false,
        error: { code: 'VALIDATION_ERROR', message: 'Invalid query params' },
      }),
    });

    const error = (await swrEnvelopeFetcher('/api/cv?limit=0').catch((err) => err)) as HttpError;

    expect(isHttpError(error)).toBe(true);
    expect(error.code).toBe('VALIDATION_ERROR');
    expect(error.status).toBe(400);
  });
});

describe('error helpers', () => {
  it('toActionFailure extracts message and fieldErrors', () => {
    const error = createHttpError('Invalid', 400, 'VALIDATION_ERROR', { fieldErrors: { method: 'Required' } });

    expect(toActionFailure(error)).toEqual({
      success: false,
      error: 'Invalid',
      fieldErrors: { method: 'Required' },
    });
  });

  it('getErrorMessage falls back for unknown shapes', () => {
    expect(getErrorMessage(new Error('boom'))).toBe('boom');
    expect(getErrorMessage({ error: { message: 'Bad' } })).toBe('Bad');
    expect(getErrorMessage(null, 'fallback')).toBe('fallback');
  });

  it('getFieldErrors returns undefined when absent', () => {
    expect(getFieldErrors(new Error('x'))).toBeUndefined();
    expect(getFieldErrors(createHttpError('m', 500))).toBeUndefined();
  });
});
