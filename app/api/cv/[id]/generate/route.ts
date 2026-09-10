import { eq } from 'drizzle-orm';
import { db } from '~/config/db';
import { cvsTable, profilesTable } from '~/db/schema';
import {
  badRequestResponse,
  errorResponse,
  insufficientCreditResponse,
  notFoundResponse,
  resourceResponse,
  unauthorizedResponse,
} from '~/utils/api-response';
import { InsufficientCreditError, debitCredit } from '~/utils/credit/debit';
import { generateCvContent } from '~/utils/llm/generate-cv';
import { getSessionUserId } from '~/utils/server-auth';

type RouteContext = {
  params: Promise<{ id: string }>;
};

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
      await debitCredit(tx, userId, id);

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
