import { describe, expect, it } from 'vitest';
import {
  buildPaginationMeta,
  DEFAULT_LIMIT,
  DEFAULT_PAGE,
  MAX_LIMIT,
  MAX_PAGE,
  paginationQuerySchema,
} from './pagination';

describe('paginationQuerySchema', () => {
  it('applies default page and limit for empty params', () => {
    const result = paginationQuerySchema.safeParse({});

    expect(result.success).toBe(true);
    if (!result.success) return;
    expect(result.data).toEqual({ page: 1, limit: 10 });
  });

  it('states the pagination defaults', () => {
    expect(DEFAULT_PAGE).toBe(1);
    expect(DEFAULT_LIMIT).toBe(10);
    expect(MAX_LIMIT).toBe(30);
  });

  it('coerces string params from URLSearchParams', () => {
    const result = paginationQuerySchema.safeParse({ page: '2', limit: '3' });

    expect(result.success).toBe(true);
    if (!result.success) return;
    expect(result.data).toEqual({ page: 2, limit: 3 });
  });

  it('defaults page to 1 when only limit is provided', () => {
    const result = paginationQuerySchema.safeParse({ limit: '3' });

    expect(result.success).toBe(true);
    if (!result.success) return;
    expect(result.data).toEqual({ page: 1, limit: 3 });
  });

  it('accepts limit at the maximum boundary', () => {
    const result = paginationQuerySchema.safeParse({ limit: String(MAX_LIMIT) });

    expect(result.success).toBe(true);
    if (!result.success) return;
    expect(result.data.limit).toBe(MAX_LIMIT);
  });

  it('accepts surrounding whitespace around digits', () => {
    const result = paginationQuerySchema.safeParse({ limit: ' 3 ' });

    expect(result.success).toBe(true);
    if (!result.success) return;
    expect(result.data.limit).toBe(3);
  });

  it('rejects limit below 1', () => {
    expect(paginationQuerySchema.safeParse({ limit: '0' }).success).toBe(false);
    expect(paginationQuerySchema.safeParse({ limit: '-1' }).success).toBe(false);
  });

  it('rejects limit above the maximum', () => {
    expect(paginationQuerySchema.safeParse({ limit: String(MAX_LIMIT + 1) }).success).toBe(false);
  });

  it('rejects page below 1', () => {
    expect(paginationQuerySchema.safeParse({ page: '0' }).success).toBe(false);
    expect(paginationQuerySchema.safeParse({ page: '-3' }).success).toBe(false);
  });

  it('rejects page above the maximum', () => {
    expect(paginationQuerySchema.safeParse({ page: String(MAX_PAGE + 1) }).success).toBe(false);
    expect(paginationQuerySchema.safeParse({ page: String(MAX_PAGE) }).success).toBe(true);
  });

  it('keeps page * limit within the safe integer range', () => {
    // Guards the `(page - 1) * limit` offset computation in the route.
    expect(MAX_PAGE * MAX_LIMIT).toBeLessThan(Number.MAX_SAFE_INTEGER);
  });

  it('rejects non-numeric limit and page', () => {
    expect(paginationQuerySchema.safeParse({ limit: 'abc' }).success).toBe(false);
    expect(paginationQuerySchema.safeParse({ page: 'abc' }).success).toBe(false);
  });

  it('rejects fractional limit and page', () => {
    expect(paginationQuerySchema.safeParse({ limit: '1.5' }).success).toBe(false);
    expect(paginationQuerySchema.safeParse({ page: '2.5' }).success).toBe(false);
  });

  it('rejects empty and whitespace-only params instead of coercing to 0', () => {
    expect(paginationQuerySchema.safeParse({ limit: '' }).success).toBe(false);
    expect(paginationQuerySchema.safeParse({ limit: '  ' }).success).toBe(false);
    expect(paginationQuerySchema.safeParse({ page: '' }).success).toBe(false);
  });

  it('rejects alternate numeric notations', () => {
    expect(paginationQuerySchema.safeParse({ limit: '0x10' }).success).toBe(false);
    expect(paginationQuerySchema.safeParse({ limit: '1e2' }).success).toBe(false);
    expect(paginationQuerySchema.safeParse({ limit: 'Infinity' }).success).toBe(false);
  });

  it('rejects non-string, non-number values', () => {
    expect(paginationQuerySchema.safeParse({ limit: null }).success).toBe(false);
    expect(paginationQuerySchema.safeParse({ limit: ['3'] }).success).toBe(false);
    expect(paginationQuerySchema.safeParse({ limit: true }).success).toBe(false);
  });
});

describe('buildPaginationMeta', () => {
  const rows = [{ id: 1 }, { id: 2 }, { id: 3 }, { id: 4 }];

  it('drops the limit+1 probe row and sets hasNext', () => {
    const result = buildPaginationMeta({ rows, page: 1, limit: 3 });

    expect(result.rows).toEqual([{ id: 1 }, { id: 2 }, { id: 3 }]);
    expect(result.meta).toEqual({ page: 1, limit: 3, hasNext: true });
  });

  it('keeps rows when length equals limit', () => {
    const result = buildPaginationMeta({ rows, page: 1, limit: 4 });

    expect(result.rows).toHaveLength(4);
    expect(result.meta.hasNext).toBe(false);
  });

  it('keeps rows when length is below limit', () => {
    const result = buildPaginationMeta({ rows: rows.slice(0, 2), page: 2, limit: 20 });

    expect(result.rows).toHaveLength(2);
    expect(result.meta).toEqual({ page: 2, limit: 20, hasNext: false });
  });

  it('returns empty data and hasNext false for an empty result', () => {
    const result = buildPaginationMeta<{ id: number }>({ rows: [], page: 99, limit: 20 });

    expect(result.rows).toEqual([]);
    expect(result.meta).toEqual({ page: 99, limit: 20, hasNext: false });
  });

  it('does not mutate the input rows array', () => {
    buildPaginationMeta({ rows, page: 1, limit: 2 });

    expect(rows).toHaveLength(4);
  });
});
