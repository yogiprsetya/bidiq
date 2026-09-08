import { eq } from 'drizzle-orm';
import { db } from '~/config/db';
import { profilesTable } from '~/db/schema';
import { profileSchema, zodFieldErrors } from '~/schema';
import {
  badRequestResponse,
  resourceResponse,
  unauthorizedResponse,
  validationErrorResponse,
} from '~/utils/api-response';
import { getSessionUserId } from '~/utils/server-auth';

export const GET = async () => {
  const userId = await getSessionUserId();

  if (!userId) return unauthorizedResponse();

  const rows = await db.select().from(profilesTable).where(eq(profilesTable.userId, userId));

  return resourceResponse('profile', rows[0] ?? null);
};

export const PUT = async (request: Request) => {
  const userId = await getSessionUserId();

  if (!userId) return unauthorizedResponse();

  let body: unknown;

  try {
    body = await request.json();
  } catch {
    return badRequestResponse('Invalid JSON body');
  }

  const parsed = profileSchema.safeParse(body ?? {});

  if (!parsed.success) return validationErrorResponse('Invalid profile data', zodFieldErrors(parsed.error));

  const values = {
    userId,
    fullName: parsed.data.fullName,
    headline: parsed.data.headline,
    summary: parsed.data.summary,
    experience: parsed.data.experience,
    education: parsed.data.education,
    skills: parsed.data.skills,
    contact: parsed.data.contact,
    updatedAt: new Date(),
  };

  const [profile] = await db
    .insert(profilesTable)
    .values(values)
    .onConflictDoUpdate({ target: profilesTable.userId, set: values })
    .returning();

  return resourceResponse('profile', profile);
};

export const PATCH = PUT;
