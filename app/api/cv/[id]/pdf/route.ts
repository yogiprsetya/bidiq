import { eq } from 'drizzle-orm';
import { db } from '~/config/db';
import { cvsTable, profilesTable } from '~/db/schema';
import type { CvGeneratedContent } from '~/db/schema';
import { badRequestResponse, notFoundResponse, unauthorizedResponse } from '~/utils/api-response';
import { normalizeLinks } from '~/utils/profile-links';
import { getSessionUserId } from '~/utils/server-auth';

type RouteContext = {
  params: Promise<{ id: string }>;
};

type CvPdfProfile = {
  fullName?: string | null;
  headline?: string | null;
  contact?: {
    email?: string | null;
    phone?: string | null;
    location?: string | null;
    links?: unknown;
  } | null;
  education?:
    | {
        school: string;
        degree: string;
        start: string;
        end?: string | null;
      }[]
    | null;
};

type CvPdfOptions = {
  jobTitle: string;
  company: string;
  content: CvGeneratedContent;
  profile?: CvPdfProfile | null;
};

const PDF_PAGE_WIDTH = 612;

const PDF_PAGE_HEIGHT = 792;

const PDF_MARGIN_X = 36;

const PDF_MARGIN_TOP = 40;

const PDF_MARGIN_BOTTOM = 40;

const COLOR_DARK = '0.07 0.09 0.15';

const COLOR_MUTED = '0.33 0.37 0.44';

const COLOR_RULE = '0.61 0.64 0.69';

const SEPARATOR = ' · ';

const displayLink = (raw: string): string =>
  sanitizePdfText(raw)
    .replace(/^https?:\/\//i, '')
    .replace(/^www\./i, '')
    .replace(/\/$/, '')
    .slice(0, 60);

const estimateWidth = (text: string, size: number, bold: boolean): number => measureText(text, size, bold);

// Helvetica / Helvetica-Bold WinAnsi glyph widths, units-per-em (÷1000 × size = pt).
// Index 0 = code 32 (space) through code 126 (~).
const HELVETICA_REGULAR_WIDTHS: number[] = [
  278, 278, 355, 556, 556, 889, 667, 191, 333, 333, 389, 584, 278, 333, 278, 278, 556, 556, 556, 556, 556, 556,
  556, 556, 556, 556, 278, 278, 584, 584, 584, 556, 1015, 667, 667, 722, 722, 667, 611, 778, 722, 278, 500, 667,
  556, 833, 722, 778, 667, 778, 722, 667, 611, 722, 667, 944, 667, 667, 611, 278, 278, 278, 469, 556, 333, 556,
  556, 500, 556, 556, 278, 556, 556, 222, 222, 500, 222, 833, 556, 556, 556, 556, 556, 333, 500, 278, 556, 500,
  722, 500, 500, 500, 334, 260, 334, 584,
];

const HELVETICA_BOLD_WIDTHS: number[] = [
  278, 333, 474, 556, 556, 889, 722, 238, 333, 333, 389, 584, 278, 333, 278, 278, 556, 556, 556, 556, 556, 556,
  556, 556, 556, 556, 333, 333, 584, 584, 584, 611, 975, 722, 722, 722, 722, 667, 611, 778, 722, 278, 556, 722,
  611, 833, 722, 778, 667, 778, 722, 667, 611, 722, 667, 944, 667, 667, 611, 333, 278, 333, 469, 556, 333, 556,
  611, 556, 611, 556, 333, 611, 611, 278, 278, 556, 278, 889, 611, 611, 611, 611, 611, 389, 556, 333, 611, 556,
  778, 556, 556, 500, 389, 280, 389, 584,
];

const WINANSI_EXTRA_WIDTHS: Record<string, number> = {
  '·': 278,
  '–': 556,
  '•': 350,
};

const measureText = (text: string, size: number, bold: boolean): number => {
  const table = bold ? HELVETICA_BOLD_WIDTHS : HELVETICA_REGULAR_WIDTHS;

  let total = 0;

  for (const ch of text) {
    const extra = WINANSI_EXTRA_WIDTHS[ch];

    if (extra !== undefined) {
      total += extra;

      continue;
    }

    const code = ch.charCodeAt(0);

    total += code >= 32 && code <= 126 ? (HELVETICA_REGULAR_WIDTHS[code - 32] ?? 556) : 556;

    if (bold && code >= 32 && code <= 126)
      total += (table[code - 32] ?? 556) - (HELVETICA_REGULAR_WIDTHS[code - 32] ?? 556);
  }

  return (total / 1000) * size;
};

const UNICODE_PUNCT_MAP: Record<string, string> = {
  '−': '-',
  '“': '"',
  '”': '"',
  '‘': "'",
  '’': "'",
  '…': '...',
};

const sanitizePdfText = (raw: string): string => {
  const mapped = raw.replace(/[—−“”‘’\u2026]/g, (ch) => UNICODE_PUNCT_MAP[ch] ?? ' ');

  const ascii = mapped
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^\x20-\x7E\n·–•]/g, '?');

  return ascii
    .split('\n')
    .map((line) => line.replace(/[ \t]+/g, ' ').trim())
    .join('\n')
    .trim();
};

const escapePdfText = (raw: string): string =>
  raw
    .replace(/\\/g, '\\\\')
    .replace(/\(/g, '\\(')
    .replace(/\)/g, '\\)')
    .replace(/·/g, '\\267')
    .replace(/–/g, '\\226')
    .replace(/•/g, '\\225')
    .replace(/[^\x20-\x7E]/g, '?');

const CONTENT_WIDTH = PDF_PAGE_WIDTH - PDF_MARGIN_X * 2;

const wrapByWidth = (text: string, size: number, bold: boolean, maxWidth: number): string[] => {
  const words = text.split(/\s+/).filter(Boolean);

  if (words.length === 0) return [];

  const lines: string[] = [];
  let current = '';

  for (const word of words) {
    const next = current ? `${current} ${word}` : word;

    if (estimateWidth(next, size, bold) > maxWidth && current) {
      lines.push(current);
      current = word;
    } else {
      current = next;
    }
  }

  if (current) lines.push(current);

  return lines;
};

type PdfLine = {
  text: string;
  font: 'F1' | 'F2';
  size: number;
  indent?: number;
  spaceAfter?: number;
  right?: string;
  rightFont?: 'F1' | 'F2';
  rightSize?: number;
  color?: string;
  bullet?: boolean;
  bulletIndent?: number;
};

const pushParagraph = (
  lines: PdfLine[],
  raw: string,
  font: 'F1' | 'F2',
  size: number,
  maxWidth: number = CONTENT_WIDTH,
  indent = 0
) => {
  const clean = sanitizePdfText(raw);

  if (!clean) return;

  const bold = font === 'F2';

  for (const paragraph of clean.split('\n')) {
    if (!paragraph.trim()) {
      lines.push({ text: '', font, size, spaceAfter: size * 0.4 });

      continue;
    }

    for (const wrapped of wrapByWidth(paragraph, size, bold, maxWidth - indent)) {
      lines.push({ text: wrapped, font, size, indent, color: COLOR_DARK });
    }
  }
};

const pushHeading = (lines: PdfLine[], raw: string) => {
  const clean = sanitizePdfText(raw).toUpperCase();

  if (!clean) return;

  lines.push({ text: '', font: 'F1', size: 6, spaceAfter: 4 });
  lines.push({ text: clean.slice(0, 90), font: 'F2', size: 10, spaceAfter: 6, color: COLOR_DARK });
};

const pushRule = (lines: PdfLine[]) => {
  lines.push({ text: '__RULE__', font: 'F1', size: 8, spaceAfter: 8 });
};

const formatPeriod = (start?: string | null, end?: string | null): string => {
  const cleanStart = sanitizePdfText(String(start ?? '')).slice(0, 40);
  const cleanEnd = sanitizePdfText(String(end ?? '')).slice(0, 40);

  if (cleanStart && cleanEnd) return `${cleanStart} – ${cleanEnd}`;

  return cleanStart || cleanEnd;
};

const buildPdfLines = (opts: CvPdfOptions): PdfLine[] => {
  const lines: PdfLine[] = [];
  const content = opts.content;
  const profile = opts.profile ?? null;

  const name = sanitizePdfText(profile?.fullName ?? '').slice(0, 90) || 'Curriculum Vitae';

  lines.push({ text: name, font: 'F2', size: 20, spaceAfter: 2, color: COLOR_DARK });

  const headline = sanitizePdfText(profile?.headline ?? '').slice(0, 120);

  if (headline) {
    lines.push({ text: headline, font: 'F1', size: 11, spaceAfter: 4, color: COLOR_MUTED });
  }

  const contactParts = [profile?.contact?.email, profile?.contact?.phone, profile?.contact?.location]
    .map((part) => sanitizePdfText(String(part ?? '')).slice(0, 60))
    .filter(Boolean);

  const links = normalizeLinks(profile?.contact?.links)
    .map(({ link, label }) => sanitizePdfText(label).slice(0, 60) || displayLink(link))
    .filter(Boolean);

  const contactLine = [...contactParts, ...links].join(SEPARATOR).slice(0, 220);

  if (contactLine) {
    pushParagraph(lines, contactLine, 'F1', 9);
    lines.push({ text: '', font: 'F1', size: 4, spaceAfter: 2 });
  }

  pushRule(lines);

  const summary = sanitizePdfText(content.summary ?? '');

  if (summary) {
    pushHeading(lines, 'Summary');
    pushParagraph(lines, summary, 'F1', 10);
  }

  const experience = content.experience ?? [];

  if (experience.length > 0) {
    pushHeading(lines, 'Experience');
    pushRule(lines);

    for (const exp of experience) {
      const title = sanitizePdfText(exp.title ?? '').slice(0, 70);
      const period = formatPeriod(exp.start, exp.end);

      if (title) {
        lines.push({
          text: title,
          font: 'F2',
          size: 10,
          spaceAfter: 2,
          color: COLOR_DARK,
          ...(period ? { right: period, rightFont: 'F1', rightSize: 10 } : {}),
        });
      } else if (period) {
        lines.push({ text: period, font: 'F1', size: 10, spaceAfter: 2, color: COLOR_MUTED });
      }

      const company = sanitizePdfText(exp.company ?? '').slice(0, 70);

      if (company) {
        lines.push({ text: company, font: 'F2', size: 10, spaceAfter: 3, color: COLOR_DARK });
      }

      for (const bullet of exp.bullets ?? []) {
        const clean = sanitizePdfText(bullet);

        if (!clean) continue;

        const bulletIndent = 13;
        const bulletTextIndent = 22;
        const wrapped = wrapByWidth(clean, 10, false, CONTENT_WIDTH - bulletTextIndent);

        for (const [lineIndex, line] of wrapped.entries()) {
          const isFirst = lineIndex === 0;

          lines.push({
            text: line,
            font: 'F1',
            size: 10,
            indent: isFirst ? bulletTextIndent : bulletIndent,
            color: COLOR_DARK,
            ...(isFirst ? { bullet: true, bulletIndent } : {}),
          });
        }
      }

      lines.push({ text: '', font: 'F1', size: 4, spaceAfter: 6 });
    }
  }

  const education = profile?.education ?? [];

  if (education.length > 0) {
    pushHeading(lines, 'Education');
    pushRule(lines);

    for (const edu of education.slice(0, 10)) {
      const degree = sanitizePdfText(edu.degree ?? '').slice(0, 70);
      const period = formatPeriod(edu.start, edu.end);

      if (degree) {
        lines.push({
          text: degree,
          font: 'F2',
          size: 10,
          spaceAfter: 2,
          color: COLOR_DARK,
          ...(period ? { right: period, rightFont: 'F1', rightSize: 10 } : {}),
        });
      } else if (period) {
        lines.push({ text: period, font: 'F1', size: 10, spaceAfter: 2, color: COLOR_MUTED });
      }

      const school = sanitizePdfText(edu.school ?? '').slice(0, 70);

      if (school) {
        lines.push({ text: school, font: 'F1', size: 10, spaceAfter: 2, color: COLOR_DARK });
      }

      lines.push({ text: '', font: 'F1', size: 2, spaceAfter: 4 });
    }
  }

  const skills = (content.skills ?? []).map((skill) => sanitizePdfText(skill)).filter(Boolean);

  if (skills.length > 0) {
    pushHeading(lines, 'Skills');
    pushRule(lines);
    pushParagraph(lines, skills.join(SEPARATOR).slice(0, 2000), 'F1', 10);
  }

  return lines.filter((line, index) => line.text !== '' || index < lines.length - 1);
};

const renderPageStream = (pageLines: PdfLine[]): string => {
  const ops: string[] = [];
  let y = PDF_PAGE_HEIGHT - PDF_MARGIN_TOP;

  for (const line of pageLines) {
    const height = line.text === '' ? line.size + (line.spaceAfter ?? 0) : line.size * 1.35;

    if (line.text === '__RULE__') {
      const ruleY = Math.round(y - 4);

      ops.push(
        `${COLOR_RULE} RG ${COLOR_RULE} rg 0.8 w ${PDF_MARGIN_X} ${ruleY} m ${PDF_PAGE_WIDTH - PDF_MARGIN_X} ${ruleY} l S 0 G 0 g`
      );
      y -= 6 + (line.spaceAfter ?? 0);

      continue;
    }

    if (line.text !== '') {
      const x = PDF_MARGIN_X + (line.indent ?? 0);
      const textY = Math.round((y - line.size) * 100) / 100;
      const color = line.color ?? COLOR_DARK;

      if (line.bullet) {
        const dotX = PDF_MARGIN_X + (line.bulletIndent ?? 13);
        const dotY = Math.round((textY + line.size * 0.35) * 100) / 100;
        const r = 1.1;
        const k = 0.5523 * r;

        ops.push(
          `${color} RG ${color} rg ${dotX - r} ${dotY} m ` +
            `${dotX - r} ${dotY + k} ${dotX - k} ${dotY + r} ${dotX} ${dotY + r} c ` +
            `${dotX + k} ${dotY + r} ${dotX + r} ${dotY + k} ${dotX + r} ${dotY} c ` +
            `${dotX + r} ${dotY - k} ${dotX + k} ${dotY - r} ${dotX} ${dotY - r} c ` +
            `${dotX - k} ${dotY - r} ${dotX - r} ${dotY - k} ${dotX - r} ${dotY} c ` +
            `f 0 G 0 g`
        );
      }

      ops.push(
        `${color} RG ${color} rg BT /${line.font} ${line.size} Tf ${x} ${textY} Td (${escapePdfText(line.text)}) Tj ET 0 G 0 g`
      );

      if (line.right) {
        const rightSize = line.rightSize ?? line.size;
        const rightWidth = estimateWidth(line.right, rightSize, line.rightFont === 'F2');
        const rightX = Math.round((PDF_PAGE_WIDTH - PDF_MARGIN_X - rightWidth) * 100) / 100;

        ops.push(
          `${COLOR_MUTED} RG ${COLOR_MUTED} rg BT /${line.rightFont ?? 'F1'} ${rightSize} Tf ${rightX} ${textY} Td (${escapePdfText(line.right)}) Tj ET 0 G 0 g`
        );
      }
    }

    y -= height + (line.spaceAfter ?? 0);
  }

  return ops.join('\n');
};

const buildPdfDocument = (pageStreams: string[]): Uint8Array => {
  const encoder = new TextEncoder();
  const header = '%PDF-1.4\n';
  const objects: string[] = [];

  const pageCount = pageStreams.length;
  const pageIds: number[] = [];
  const contentIds: number[] = [];

  let nextId = 1;

  const catalogId = nextId++;
  const pagesId = nextId++;

  for (let i = 0; i < pageCount; i++) {
    pageIds.push(nextId++);
  }

  for (let i = 0; i < pageCount; i++) {
    contentIds.push(nextId++);
  }

  const fontRegularId = nextId++;
  const fontBoldId = nextId++;

  objects[catalogId] = `${catalogId} 0 obj << /Type /Catalog /Pages ${pagesId} 0 R >> endobj\n`;
  objects[pagesId] =
    `${pagesId} 0 obj << /Type /Pages /Kids [${pageIds.map((id) => `${id} 0 R`).join(' ')}] /Count ${pageCount} >> endobj\n`;

  for (let i = 0; i < pageCount; i++) {
    const pageId = pageIds[i];
    const contentId = contentIds[i];

    objects[pageId] =
      `${pageId} 0 obj << /Type /Page /Parent ${pagesId} 0 R ` +
      `/MediaBox [0 0 ${PDF_PAGE_WIDTH} ${PDF_PAGE_HEIGHT}] /Contents ${contentId} 0 R ` +
      `/Resources << /Font << /F1 ${fontRegularId} 0 R /F2 ${fontBoldId} 0 R >> >> >> endobj\n`;
  }

  for (let i = 0; i < pageCount; i++) {
    const contentId = contentIds[i];
    const stream = pageStreams[i] ?? '';
    const length = encoder.encode(stream).length;

    objects[contentId] = `${contentId} 0 obj << /Length ${length} >> stream\n${stream}\nendstream endobj\n`;
  }

  objects[fontRegularId] =
    `${fontRegularId} 0 obj << /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >> endobj\n`;
  objects[fontBoldId] =
    `${fontBoldId} 0 obj << /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >> endobj\n`;

  const orderedIds = [catalogId, pagesId, ...pageIds, ...contentIds, fontRegularId, fontBoldId];
  const chunks: Uint8Array[] = [encoder.encode(header)];
  const offsets: number[] = [0];
  let offset = chunks[0].length;

  for (const id of orderedIds) {
    offsets[id] = offset;

    const bytes = encoder.encode(objects[id]);

    chunks.push(bytes);
    offset += bytes.length;
  }

  const totalObjects = nextId;
  let xref = `xref\n0 ${totalObjects}\n0000000000 65535 f \n`;

  for (let id = 1; id < totalObjects; id++) {
    xref += `${String(offsets[id] ?? 0).padStart(10, '0')} 00000 n \n`;
  }

  xref += `trailer << /Size ${totalObjects} /Root ${catalogId} 0 R >>\nstartxref\n${offset}\n%%EOF`;

  chunks.push(encoder.encode(xref));

  const total = chunks.reduce((sum, chunk) => sum + chunk.length, 0);
  const out = new Uint8Array(total);

  let cursor = 0;

  for (const chunk of chunks) {
    out.set(chunk, cursor);
    cursor += chunk.length;
  }

  return out;
};

export const buildCvPdf = (opts: CvPdfOptions): Uint8Array => {
  const lines = buildPdfLines(opts);

  const pages: PdfLine[][] = [[]];
  let y = PDF_PAGE_HEIGHT - PDF_MARGIN_TOP;
  const bottomLimit = PDF_MARGIN_BOTTOM + 20;

  for (const line of lines) {
    const height =
      line.text === '' || line.text === '__RULE__'
        ? 6 + (line.spaceAfter ?? 0)
        : line.size * 1.35 + (line.spaceAfter ?? 0);

    if (y - height < bottomLimit && pages[pages.length - 1].length > 0) {
      pages.push([]);
      y = PDF_PAGE_HEIGHT - PDF_MARGIN_TOP;
    }

    pages[pages.length - 1].push(line);
    y -= height;
  }

  const streams = pages.map((pageLines) => renderPageStream(pageLines));

  return buildPdfDocument(streams);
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

  let profile: CvPdfProfile | null = null;

  try {
    const profileRows = await db.select().from(profilesTable).where(eq(profilesTable.userId, userId));

    profile = (profileRows[0] as CvPdfProfile | undefined) ?? null;
  } catch {
    profile = null;
  }

  const pdf = buildCvPdf({
    jobTitle: existing.jobTitle,
    company: existing.company,
    content: existing.generatedContent as CvGeneratedContent,
    profile,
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
