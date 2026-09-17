import { describe, expect, it } from 'vitest';
import { DEFAULT_LIMIT, MAX_LIMIT } from '~/schema/pagination';
import { parsePaginationQuery } from './pagination';

const request = (url = 'http://localhost/api/things') => new Request(url);

describe('parsePaginationQuery', () => {
  it('falls back to the shared defaults when no params are given', () => {
    const parsed = parsePaginationQuery(request());

    expect(parsed).toEqual({ page: 1, limit: DEFAULT_LIMIT, offset: 0 });
  });

  it('reads limit and keeps page at 1', () => {
    const parsed = parsePaginationQuery(request('http://localhost/api/things?limit=3'));

    expect(parsed).toEqual({ page: 1, limit: 3, offset: 0 });
  });

  it('derives the offset from page and limit', () => {
    const parsed = parsePaginationQuery(request('http://localhost/api/things?page=2&limit=10'));

    expect(parsed).toEqual({ page: 2, limit: 10, offset: 10 });
  });

  it('derives the offset for later pages', () => {
    const parsed = parsePaginationQuery(request('http://localhost/api/things?page=4&limit=5'));

    expect(parsed).toEqual({ page: 4, limit: 5, offset: 15 });
  });

  it.each([
    ['limit=0', 'limit below the minimum'],
    [`limit=${MAX_LIMIT + 1}`, 'limit above the maximum'],
    ['limit=abc', 'non-numeric limit'],
    ['page=0', 'page below the minimum'],
    ['page=abc', 'non-numeric page'],
  ])('returns a 400 response for %s (%s)', async (query) => {
    const parsed = parsePaginationQuery(request(`http://localhost/api/things?${query}`));

    if (!('error' in parsed)) throw new Error('expected an error response');

    const body = await parsed.error.json();

    expect(parsed.error.status).toBe(400);
    expect(body.error.code).toBe('VALIDATION_ERROR');
    expect(body.error.details.fieldErrors).toBeDefined();
  });

  it('carries no error key on success', () => {
    const parsed = parsePaginationQuery(request());

    expect('error' in parsed).toBe(false);
  });
});
