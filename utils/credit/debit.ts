import { eq } from 'drizzle-orm';

import { db } from '~/config/db';
import { creditLedgerTable } from '~/db/schema';

export class InsufficientCreditError extends Error {
  constructor(message = 'Insufficient credit') {
    super(message);
    this.name = 'InsufficientCreditError';
  }
}

type CreditTx = Pick<typeof db, 'insert' | 'select'>;

export const getCreditBalance = async (tx: Pick<CreditTx, 'select'>, userId: string): Promise<number> => {
  const rows = await tx.select().from(creditLedgerTable).where(eq(creditLedgerTable.userId, userId));

  return rows.reduce((sum, row) => sum + (row.delta ?? 0), 0);
};

export const debitCredit = async (tx: CreditTx, userId: string, refId: string): Promise<void> => {
  const balance = await getCreditBalance(tx, userId);

  if (balance < 1) throw new InsufficientCreditError();

  await tx.insert(creditLedgerTable).values({
    userId,
    delta: -1,
    reason: 'generate',
    refType: 'cv',
    refId,
  });
};
