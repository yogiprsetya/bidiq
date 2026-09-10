import { eq } from 'drizzle-orm';
import { db } from '~/config/db';
import { cvsTable } from '~/db/schema';
import type { CvGeneratedContent } from '~/db/schema';
import { badRequestResponse, notFoundResponse, unauthorizedResponse } from '~/utils/api-response';
import { getSessionUserId } from '~/utils/server-auth';

type RouteContext = {
  params: Promise<{ id: string }>;
};

const escapePdfText = (raw: string): string =>
  raw.replace(/\\/g, '\\\\').replace(/\(/g, '\\(').replace(/\)/g, '\\)').slice(0, 1000);

export const buildCvPdf = (opts: {
  jobTitle: string;
  company: string;
  content: CvGeneratedContent;
}): Uint8Array => {
  const lines = [
    `${opts.jobTitle} - ${opts.company}`,
    '',
    opts.content.summary ?? '',
    '',
    `Skills: ${(opts.content.skills ?? []).join(', ')}`,
  ];

  const textOps = lines.map((line) => `(${escapePdfText(line)}) Tj T*`).join('\n');

  const stream = `BT /F1 12 Tf 72 720 Td 14 TL ${textOps} ET`;
  const streamBytes = new TextEncoder().encode(stream);

  const parts: (string | Uint8Array)[] = [
    '%PDF-1.4\n',
    '1 0 obj << /Type /Catalog /Pages 2 0 R >> endobj\n',
    '2 0 obj << /Type /Pages /Kids [3 0 R] /Count 1 >> endobj\n',
    '3 0 obj << /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >> endobj\n',
    `4 0 obj << /Length ${streamBytes.length} >> stream\n`,
    streamBytes,
    '\nendstream endobj\n',
    '5 0 obj << /Type /Font /Subtype /Type1 /BaseFont /Helvetica >> endobj\n',
    'trailer << /Root 1 0 R >>\n%%EOF',
  ];

  const chunks = parts.map((part) => (typeof part === 'string' ? new TextEncoder().encode(part) : part));
  const total = chunks.reduce((sum, chunk) => sum + chunk.length, 0);
  const out = new Uint8Array(total);

  let offset = 0;

  for (const chunk of chunks) {
    out.set(chunk, offset);
    offset += chunk.length;
  }

  return out;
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

  if (!existing.generatedContent) return notFoundResponse('CV not generated yet');

  const pdf = buildCvPdf({
    jobTitle: existing.jobTitle,
    company: existing.company,
    content: existing.generatedContent as CvGeneratedContent,
  });

  return new Response(pdf as unknown as BodyInit, {
    status: 200,
    headers: {
      'Content-Type': 'application/pdf',
      'Content-Disposition': `attachment; filename="cv-${existing.id}.pdf"`,
      'Content-Length': String(pdf.length),
    },
  });
};
