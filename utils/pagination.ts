import { paginationQuerySchema, zodFieldErrors } from '~/schema';
import { validationErrorResponse } from '~/utils/api-response';

type PaginationError = { error: ReturnType<typeof validationErrorResponse> };

type PaginationParams = { page: number; limit: number; offset: number };

/**
 * Reads `?page`/`?limit` from a collection request against the shared contract
 * and derives `offset`, so routes never repeat the parse-then-validate dance.
 * Returns an `error` response instead of throwing so callers can early-return.
 */
export const parsePaginationQuery = (request: Request): PaginationError | PaginationParams => {
  const searchParams = Object.fromEntries(new URL(request.url).searchParams);
  const parsed = paginationQuerySchema.safeParse(searchParams);

  if (!parsed.success) {
    return { error: validationErrorResponse('Invalid query params', zodFieldErrors(parsed.error)) };
  }

  const { page, limit } = parsed.data;

  return { page, limit, offset: (page - 1) * limit };
};
