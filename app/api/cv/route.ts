import { desc, eq } from 'drizzle-orm';
import { db } from '~/config/db';
import { cvsTable } from '~/db/schema';
import { buildPaginationMeta, cvCreateSchema, zodFieldErrors } from '~/schema';
import {
  paginatedCollectionResponse,
  resourceResponse,
  unauthorizedResponse,
  validationErrorResponse,
} from '~/utils/api-response';
import { parseJsonBody } from '~/utils/parse-json-body';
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
    .from(cvsTable)
    .where(eq(cvsTable.userId, userId))
    .orderBy(desc(cvsTable.createdAt), desc(cvsTable.id))
    .limit(limit + 1)
    .offset(offset);

  const { rows: cvs, meta } = buildPaginationMeta({ rows, page, limit });

  return paginatedCollectionResponse('cvs', cvs, meta);
};

export const POST = async (request: Request) => {
  const userId = await getSessionUserId();

  if (!userId) return unauthorizedResponse();

  const parsedBody = await parseJsonBody(request);

  if ('error' in parsedBody) return parsedBody.error;

  const parsed = cvCreateSchema.safeParse(parsedBody.body);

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
