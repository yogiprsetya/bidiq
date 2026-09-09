import { db } from '~/config/db';
import { profilesTable } from '~/db/schema';
import { MAX_CV_UPLOAD_BYTES, extractPdfTextWithFallback, parseCvText } from '~/utils/llm/parse-cv';
import { badRequestResponse, errorResponse, resourceResponse, unauthorizedResponse } from '~/utils/api-response';
import { getSessionUserId } from '~/utils/server-auth';

export const runtime = 'nodejs';

export const POST = async (request: Request) => {
  const userId = await getSessionUserId();

  if (!userId) return unauthorizedResponse();

  let formData: FormData;

  try {
    formData = await request.formData();
  } catch {
    return badRequestResponse('File CV wajib diunggah');
  }

  const file = formData.get('file');

  if (!(file instanceof File) || file.size === 0) return badRequestResponse('File CV wajib diunggah');

  if (file.size > MAX_CV_UPLOAD_BYTES) return badRequestResponse('Ukuran file melebihi 5MB');

  const bytes = new Uint8Array(await file.arrayBuffer());

  let text: string;

  try {
    text = await extractPdfTextWithFallback(bytes);
  } catch (error) {
    return badRequestResponse(error instanceof Error ? error.message : 'PDF tidak valid');
  }

  try {
    const parsed = await parseCvText(text);

    const values = {
      userId,
      fullName: parsed.fullName,
      headline: parsed.headline,
      summary: parsed.summary,
      experience: parsed.experience ?? [],
      education: parsed.education ?? [],
      skills: parsed.skills ?? [],
      contact: parsed.contact ?? {},
      updatedAt: new Date(),
    };

    const [saved] = await db
      .insert(profilesTable)
      .values(values)
      .onConflictDoUpdate({ target: profilesTable.userId, set: values })
      .returning();

    return resourceResponse('profile', saved ?? parsed);
  } catch (error) {
    return errorResponse(error instanceof Error ? error.message : 'Gagal mem-parse CV', 500);
  }
};
