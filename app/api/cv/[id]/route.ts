import { eq } from 'drizzle-orm';
import { db } from '~/config/db';
import { cvsTable } from '~/db/schema';
import { cvPatchSchema, zodFieldErrors } from '~/schema';
import {
  badRequestResponse,
  notFoundResponse,
  resourceResponse,
  unauthorizedResponse,
  validationErrorResponse,
} from '~/utils/api-response';
import { parseJsonBody } from '~/utils/parse-json-body';
import { getSessionUserId } from '~/utils/server-auth';

type RouteContext = {
  params: Promise<{ id: string }>;
};

export const GET = async (_request: Request, context: RouteContext) => {
  const userId = await getSessionUserId();

  if (!userId) return unauthorizedResponse();

  const { id: rawId } = await context.params;
  const id = rawId?.trim();

  if (!id) return badRequestResponse('Invalid CV id');

  const rows = await db.select().from(cvsTable).where(eq(cvsTable.id, id));
  const existing = rows[0];

  if (!existing || existing.userId !== userId) return notFoundResponse('CV not found');

  return resourceResponse('cv', existing);
};

export const PATCH = async (request: Request, context: RouteContext) => {
  const userId = await getSessionUserId();

  if (!userId) return unauthorizedResponse();

  const { id: rawId } = await context.params;
  const id = rawId?.trim();

  if (!id) return badRequestResponse('Invalid CV id');

  const parsedBody = await parseJsonBody(request);

  if ('error' in parsedBody) return parsedBody.error;

  const parsed = cvPatchSchema.safeParse(parsedBody.body);

  if (!parsed.success) return validationErrorResponse('Invalid CV data', zodFieldErrors(parsed.error));

  const rows = await db.select().from(cvsTable).where(eq(cvsTable.id, id));
  const existing = rows[0];

  if (!existing || existing.userId !== userId) return notFoundResponse('CV not found');

  const [updated] = await db
    .update(cvsTable)
    .set({ ...parsed.data, updatedAt: new Date() })
    .where(eq(cvsTable.id, id))
    .returning();

  return resourceResponse('cv', updated);
};
