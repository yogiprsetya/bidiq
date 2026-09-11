import { desc, eq } from 'drizzle-orm';
import { db } from '~/config/db';
import { cvsTable } from '~/db/schema';
import { cvCreateSchema, cvListQuerySchema, zodFieldErrors } from '~/schema';
import {
  badRequestResponse,
  collectionResponse,
  resourceResponse,
  unauthorizedResponse,
  validationErrorResponse,
} from '~/utils/api-response';
import { getSessionUserId } from '~/utils/server-auth';

export const GET = async (request: Request) => {
  const userId = await getSessionUserId();

  if (!userId) return unauthorizedResponse();

  const searchParams = Object.fromEntries(new URL(request.url).searchParams);
  const parsed = cvListQuerySchema.safeParse(searchParams);

  if (!parsed.success) return validationErrorResponse('Invalid query params', zodFieldErrors(parsed.error));

  const { limit } = parsed.data;

  const query = db.select().from(cvsTable).where(eq(cvsTable.userId, userId)).orderBy(desc(cvsTable.createdAt));

  const rows = limit ? await query.limit(limit) : await query;

  return collectionResponse('cvs', rows);
};

export const POST = async (request: Request) => {
  const userId = await getSessionUserId();

  if (!userId) return unauthorizedResponse();

  let body: unknown;

  try {
    body = await request.json();
  } catch {
    return badRequestResponse('Invalid JSON body');
  }

  const parsed = cvCreateSchema.safeParse(body ?? {});

  if (!parsed.success) return validationErrorResponse('Invalid CV data', zodFieldErrors(parsed.error));

  const [cv] = await db
    .insert(cvsTable)
    .values({
      userId,
      jobTitle: parsed.data.jobTitle,
      company: parsed.data.company,
      jobLink: parsed.data.jobLink,
      jobRequirement: parsed.data.jobRequirement,
    })
    .returning();

  return resourceResponse('cv', cv, 201);
};
