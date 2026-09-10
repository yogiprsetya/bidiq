import { eq } from 'drizzle-orm';
import { db } from '~/config/db';
import { creditLedgerTable, cvsTable, profilesTable } from '~/db/schema';
import {
  badRequestResponse,
  errorResponse,
  insufficientCreditResponse,
  notFoundResponse,
  resourceResponse,
  unauthorizedResponse,
} from '~/utils/api-response';
import { generateCvContent } from '~/utils/llm/generate-cv';
import { getSessionUserId } from '~/utils/server-auth';

type RouteContext = {
  params: Promise<{ id: string }>;
};

class InsufficientCreditError extends Error {}

export const POST = async (_request: Request, context: RouteContext) => {
  const userId = await getSessionUserId();

  if (!userId) return unauthorizedResponse();

  const { id: rawId } = await context.params;
  const id = rawId?.trim();

  if (!id) return badRequestResponse('Invalid CV id');

  const rows = await db.select().from(cvsTable).where(eq(cvsTable.id, id));
  const existing = rows[0];

  if (!existing || existing.userId !== userId) return notFoundResponse('CV not found');

  try {
    const updated = await db.transaction(async (tx) => {
      const ledgerRows = await tx.select().from(creditLedgerTable).where(eq(creditLedgerTable.userId, userId));
      const balance = ledgerRows.reduce((sum, row) => sum + (row.delta ?? 0), 0);

      if (balance < 1) throw new InsufficientCreditError('Insufficient credit');

      await tx.insert(creditLedgerTable).values({
        userId,
        delta: -1,
        reason: 'generate',
        refType: 'cv',
        refId: id,
      });

      const profileRows = await tx.select().from(profilesTable).where(eq(profilesTable.userId, userId));
      const profile = profileRows[0] ?? null;

      const content = await generateCvContent({ profile, cv: existing });

      const [next] = await tx
        .update(cvsTable)
        .set({ generatedContent: content, status: 'generated', updatedAt: new Date() })
        .where(eq(cvsTable.id, id))
        .returning();

      return next;
    });

    return resourceResponse('cv', updated);
  } catch (error) {
    if (error instanceof InsufficientCreditError) return insufficientCreditResponse();

    return errorResponse(error instanceof Error ? error.message : 'Gagal generate CV', 500);
  }
};
