import type { EnvelopeMeta } from '~/schema/envelope';

/**
 * Client-side counterpart of `utils/pagination.ts`, which is server-only (it
 * imports `utils/api-response.ts` → `next/server`). Everything here is safe to
 * pull into a client component: the only import is a type, so nothing survives
 * compilation.
 */

/** Filter accepted by the paginated collection hooks. */
export type CollectionFilter = {
  limit?: number;
  /** Starting page. Later page changes go through the returned `goToPage`. */
  initialPage?: number;
};

/**
 * Builds the SWR key for one page of a collection. Page 1 is the server
 * default, so it is left out of the query string: keys written before
 * pagination existed (`/api/cv?limit=3`, `/api/credit/history`) stay valid and
 * keep their cache entry.
 */
export const buildCollectionKey = (path: string, { limit, page }: { limit?: number; page?: number } = {}) => {
  const params = new URLSearchParams();

  if (limit) params.set('limit', String(limit));
  if (page && page > 1) params.set('page', String(page));

  const query = params.toString();

  return query ? `${path}?${query}` : path;
};

/**
 * Reads the pagination block off a response envelope. `page` is deliberately
 * the server's page and not the requested one: `keepPreviousData` keeps the
 * previous page's rows on screen while the next one loads, and the page label
 * has to describe the rows sitting next to it.
 */
export const readPageMeta = (meta?: EnvelopeMeta) => ({
  page: meta?.pagination?.page,
  hasNext: meta?.pagination?.hasNext ?? false,
});

/** Replaces the "nothing here yet" copy when the URL points past the last page. */
export const OUT_OF_RANGE_MESSAGE = 'Halaman ini kosong.';

export interface PageState {
  isEmpty: boolean;
  isOutOfRange: boolean;
  showPagination: boolean;
}

/**
 * An empty later page means the URL points past the last page: the "nothing
 * here yet" copy would be wrong, and hiding the controls would strand the user
 * on a dead page. Kept beside `OUT_OF_RANGE_MESSAGE` so the rule and its copy
 * cannot drift apart.
 */
export const resolvePageState = (count: number, page: number): PageState => {
  const isEmpty = count === 0;
  const isOutOfRange = isEmpty && page > 1;

  return { isEmpty, isOutOfRange, showPagination: !isEmpty || isOutOfRange };
};
