import { desc, eq } from 'drizzle-orm';
import { db } from '~/config/db';
import { creditLedgerTable } from '~/db/schema';
import { resourceResponse, unauthorizedResponse } from '~/utils/api-response';
import { getSessionUserId } from '~/utils/server-auth';

export const GET = async () => {
  const userId = await getSessionUserId();

  if (!userId) return unauthorizedResponse();

  const rows = await db
    .select()
    .from(creditLedgerTable)
    .where(eq(creditLedgerTable.userId, userId))
    .orderBy(desc(creditLedgerTable.createdAt));

  const balance = rows.reduce((sum, row) => sum + (row.delta ?? 0), 0);

  return resourceResponse('credit', { balance, history: rows });
};
