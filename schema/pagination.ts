import { z } from 'zod';

export const DEFAULT_PAGE = 1;
export const DEFAULT_LIMIT = 10;
export const MAX_LIMIT = 30;

/**
 * Upper bound on `page`. Offset is computed as `(page - 1) * limit`, so an
 * unbounded page would overflow the safe-integer range and produce an
 * imprecise offset. `MAX_PAGE * MAX_LIMIT` stays well inside it.
 */
export const MAX_PAGE = 10_000;

const queryInt = (min: number, max: number, fallback: number) =>
  z.preprocess((value) => {
    if (typeof value !== 'string') return value;

    const trimmed = value.trim();

    return /^\d+$/.test(trimmed) ? Number(trimmed) : Number.NaN;
  }, z.number().int().min(min).max(max).default(fallback));

export const paginationQuerySchema = z.object({
  page: queryInt(1, MAX_PAGE, DEFAULT_PAGE),
  limit: queryInt(1, MAX_LIMIT, DEFAULT_LIMIT),
});

export type PaginationQuery = z.output<typeof paginationQuerySchema>;

export interface PaginationMeta {
  page: number;
  limit: number;
  hasNext: boolean;
}

export interface BuildPaginationMetaInput<T> {
  rows: T[];
  page: number;
  limit: number;
}

export interface BuildPaginationMetaResult<T> {
  rows: T[];
  meta: PaginationMeta;
}

/**
 * Expects `rows` to be the raw `limit + 1` probe result: callers fetch one row
 * more than the page size, then hand the whole set here. The extra row is
 * dropped and only used to decide `hasNext`, which avoids a `COUNT` query.
 */
export const buildPaginationMeta = <T>({
  rows,
  page,
  limit,
}: BuildPaginationMetaInput<T>): BuildPaginationMetaResult<T> => {
  const hasNext = rows.length > limit;

  return { rows: rows.slice(0, limit), meta: { page, limit, hasNext } };
};
