import { desc, eq } from 'drizzle-orm';
import { db } from '~/config/db';
import { creditLedgerTable } from '~/db/schema';
import { buildPaginationMeta } from '~/schema';
import { paginatedCollectionResponse, unauthorizedResponse } from '~/utils/api-response';
import { parsePaginationQuery } from '~/utils/pagination';
import { getSessionUserId } from '~/utils/server-auth';

export const GET = async (request: Request) => {
  const userId = await getSessionUserId();

  if (!userId) return unauthorizedResponse();

  const pagination = parsePaginationQuery(request);

  if ('error' in pagination) return pagination.error;

  const { page, limit, offset } = pagination;

  // Probe one extra row instead of running a COUNT query; `buildPaginationMeta`
  // drops it and derives `hasNext` from its presence.
  const rows = await db
    .select()
    .from(creditLedgerTable)
    .where(eq(creditLedgerTable.userId, userId))
    .orderBy(desc(creditLedgerTable.createdAt), desc(creditLedgerTable.id))
    .limit(limit + 1)
    .offset(offset);

  const { rows: history, meta } = buildPaginationMeta({ rows, page, limit });

  return paginatedCollectionResponse('history', history, meta);
};
