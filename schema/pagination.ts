import { z } from 'zod';

export const DEFAULT_PAGE = 1;
export const DEFAULT_LIMIT = 10;
export const MAX_LIMIT = 30;

const queryInt = (min: number, max: number | undefined, fallback: number) => {
  const bounded = z.number().int().safe().min(min);
  const base = max === undefined ? bounded : bounded.max(max);

  return z.preprocess((value) => {
    if (typeof value !== 'string') return value;

    const trimmed = value.trim();

    return /^\d+$/.test(trimmed) ? Number(trimmed) : Number.NaN;
  }, base.default(fallback));
};

export const paginationQuerySchema = z.object({
  page: queryInt(1, undefined, DEFAULT_PAGE),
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
