import { inflateSync } from 'node:zlib';

import { profileSchema, type ProfileParsed } from '~/schema/profile';

export const MAX_CV_UPLOAD_BYTES = 5 * 1024 * 1024;

const PDF_MAGIC = '%PDF';

const PDF_ESCAPE_MAP: Record<string, string> = {
  n: '\n',
  r: '\r',
  t: '\t',
  b: '\b',
  f: '\f',
  '(': '(',
  ')': ')',
  '\\': '\\',
};

const readOctal = (s: string, i: number): string => {
  let oct = s[i];
  let j = i + 1;

  while (oct.length < 3 && j < s.length && s[j] >= '0' && s[j] <= '7') {
    oct += s[j];
    j++;
  }

  return oct;
};

const unescapeLiteralToBytes = (inner: string): string => {
  let out = '';

  for (let i = 0; i < inner.length; i++) {
    const c = inner[i];

    if (c !== '\\') {
      out += c;

      continue;
    }

    const next = inner[i + 1];

    if (next === undefined) break;

    if (next === '\r' && inner[i + 2] === '\n') {
      i += 2;

      continue;
    }

    if (next === '\r' || next === '\n') {
      i += 1;

      continue;
    }

    if (next >= '0' && next <= '7') {
      const oct = readOctal(inner, i + 1);

      out += String.fromCharCode(parseInt(oct, 8) & 0xff);
      i += oct.length;

      continue;
    }

    out += PDF_ESCAPE_MAP[next] ?? next;

    i += 1;
  }

  return out;
};

const decodeUtf16Be = (byteStr: string, start: number, skipNull: boolean): string => {
  let out = '';

  for (let i = start; i + 1 < byteStr.length; i += 2) {
    const code = (byteStr.charCodeAt(i) << 8) | byteStr.charCodeAt(i + 1);

    if (skipNull && code === 0) continue;

    out += String.fromCharCode(code);
  }

  return out;
};

const looksLikeUtf16Be = (byteStr: string): boolean => {
  if (!byteStr.includes('\x00')) return false;

  let hasBmp = false;

  for (let i = 0; i + 1 < byteStr.length; i += 2) {
    const code = (byteStr.charCodeAt(i) << 8) | byteStr.charCodeAt(i + 1);

    if (code !== 0 && code !== 0xfeff) {
      hasBmp = true;

      break;
    }
  }

  return hasBmp;
};

const decodeBytesToText = (byteStr: string): string => {
  if (byteStr.length >= 2 && byteStr.charCodeAt(0) === 0xfe && byteStr.charCodeAt(1) === 0xff) {
    return decodeUtf16Be(byteStr, 2, false);
  }

  if (looksLikeUtf16Be(byteStr)) return decodeUtf16Be(byteStr, 0, true);

  return byteStr;
};

const decodeLiteralInner = (inner: string): string => decodeBytesToText(unescapeLiteralToBytes(inner));

const decodeHexInner = (hex: string): string => {
  const clean = hex.replace(/\s+/g, '');

  if (!clean) return '';

  const padded = clean.length % 2 === 1 ? `${clean}0` : clean;
  let byteStr = '';

  for (let i = 0; i < padded.length; i += 2) {
    const byte = parseInt(padded.slice(i, i + 2), 16);

    if (Number.isNaN(byte)) return '';

    byteStr += String.fromCharCode(byte);
  }

  return decodeBytesToText(byteStr);
};

const DELIM_CHARS = new Set([
  '\x00',
  '\t',
  '\n',
  '\f',
  '\r',
  ' ',
  '(',
  ')',
  '<',
  '>',
  '[',
  ']',
  '{',
  '}',
  '/',
  '%',
]);

const WS_CHARS = new Set(['\x00', '\t', '\n', '\f', '\r', ' ']);

const isDelim = (c: string | undefined): boolean => {
  if (c === undefined) return true;

  return DELIM_CHARS.has(c);
};

const skipComment = (s: string, i: number): number => {
  const nl = s.indexOf('\n', i);

  return nl === -1 ? s.length : nl + 1;
};

const skipWsAndComments = (s: string, i: number): number => {
  while (i < s.length) {
    const c = s[i];

    if (c === '%') {
      i = skipComment(s, i);

      continue;
    }

    if (!WS_CHARS.has(c)) break;

    i++;
  }

  return i;
};

const matchOp = (s: string, j: number, name: string): number => {
  if (!s.startsWith(name, j)) return -1;

  if (!isDelim(s[j + name.length])) return -1;

  return j + name.length;
};

const matchTextShowOp = (s: string, j: number): number => {
  const tj = matchOp(s, j, 'Tj');

  if (tj !== -1) return tj;

  if (s[j] === "'" && isDelim(s[j + 1])) return j + 1;

  if (s[j] === '"' && isDelim(s[j + 1])) return j + 1;

  return -1;
};

const parseLiteralAt = (s: string, start: number): { inner: string; next: number } | null => {
  let depth = 1;
  let inner = '';
  let i = start + 1;

  while (i < s.length) {
    const c = s[i];

    if (c === '\\') {
      if (i + 1 >= s.length) return null;

      const n = s[i + 1];

      if (n >= '0' && n <= '7') {
        const oct = readOctal(s, i + 1);

        inner += `\\${oct}`;
        i += 1 + oct.length;

        continue;
      }

      if (n === '\r' && s[i + 2] === '\n') {
        inner += '\\\r\n';
        i += 3;

        continue;
      }

      inner += `\\${n}`;
      i += 2;

      continue;
    }

    if (c === '(') {
      depth++;
      inner += c;
      i++;

      continue;
    }

    if (c === ')') {
      depth--;

      if (depth === 0) return { inner, next: i + 1 };

      inner += c;
      i++;

      continue;
    }

    inner += c;
    i++;
  }

  return null;
};

const parseHexAt = (s: string, start: number): { inner: string; next: number } | null => {
  const close = s.indexOf('>', start + 1);

  if (close === -1) return null;

  const inner = s.slice(start + 1, close);

  if (!/^[0-9A-Fa-f\s]*$/.test(inner)) return null;

  return { inner, next: close + 1 };
};

const findArrayEnd = (s: string, start: number): number => {
  let depth = 0;
  let i = start;

  while (i < s.length) {
    const c = s[i];

    if (c === '%') {
      i = skipComment(s, i);

      continue;
    }

    if (c === '(') {
      const p = parseLiteralAt(s, i);

      i = p ? p.next : i + 1;

      continue;
    }

    if (c === '<' && s[i + 1] !== '<') {
      const p = parseHexAt(s, i);

      i = p ? p.next : i + 1;

      continue;
    }

    if (c === '[') {
      depth++;
      i++;

      continue;
    }

    if (c === ']') {
      depth--;
      i++;

      if (depth === 0) return i;

      continue;
    }

    i++;
  }

  return -1;
};

const decodeTjArrayBody = (body: string): string => {
  let out = '';
  let k = 0;

  while (k < body.length) {
    const c = body[k];
    const isLiteral = c === '(';
    const isHex = c === '<' && body[k + 1] !== '<';

    if (!isLiteral && !isHex) {
      k++;

      continue;
    }

    const p = isLiteral ? parseLiteralAt(body, k) : parseHexAt(body, k);

    if (!p) break;

    out += isLiteral ? decodeLiteralInner(p.inner) : decodeHexInner(p.inner);
    k = p.next;
  }

  return out;
};

const extractTextsFromContent = (content: string): string[] => {
  const out: string[] = [];
  const hasBT = content.includes('BT');
  let inText = !hasBT;
  let i = 0;

  while (i < content.length) {
    const bt = matchOp(content, i, 'BT');

    if (bt !== -1) {
      inText = true;
      i = bt;

      continue;
    }

    const et = matchOp(content, i, 'ET');

    if (et !== -1) {
      inText = false;
      i = et;

      continue;
    }

    const c = content[i];

    if (c === '%') {
      i = skipWsAndComments(content, i);

      continue;
    }

    if (c === '(') {
      const p = parseLiteralAt(content, i);

      if (!p) {
        i++;

        continue;
      }

      const j = skipWsAndComments(content, p.next);
      const opEnd = matchTextShowOp(content, j);

      if (opEnd !== -1 && (!hasBT || inText)) out.push(decodeLiteralInner(p.inner));

      i = opEnd !== -1 ? opEnd : p.next;

      continue;
    }

    if (c === '<' && content[i + 1] !== '<') {
      const p = parseHexAt(content, i);

      if (!p) {
        i++;

        continue;
      }

      const j = skipWsAndComments(content, p.next);
      const opEnd = matchTextShowOp(content, j);

      if (opEnd !== -1 && (!hasBT || inText)) out.push(decodeHexInner(p.inner));

      i = opEnd !== -1 ? opEnd : p.next;

      continue;
    }

    if (c === '[') {
      const end = findArrayEnd(content, i);

      if (end === -1) {
        i++;

        continue;
      }

      const j = skipWsAndComments(content, end);
      const tj = matchOp(content, j, 'TJ');

      if (tj !== -1 && (!hasBT || inText)) out.push(decodeTjArrayBody(content.slice(i + 1, end - 1)));

      i = tj !== -1 ? tj : end;

      continue;
    }

    i++;
  }

  return out;
};

const decodeContentStream = (streamStr: string, isFlate: boolean): string => {
  if (!isFlate) return streamStr;

  try {
    const bytes = Uint8Array.from(streamStr, (ch) => ch.charCodeAt(0) & 0xff);

    return new TextDecoder('latin1').decode(inflateSync(bytes));
  } catch {
    return streamStr;
  }
};

const extractContentStreams = (raw: string): string[] => {
  const out: string[] = [];
  const re = /stream[\r\n]+([\s\S]*?)[\r\n]+endstream/g;
  let m: RegExpExecArray | null;

  while ((m = re.exec(raw)) !== null) {
    const dict = raw.slice(Math.max(0, m.index - 2500), m.index);

    out.push(decodeContentStream(m[1], /\/Fl(ateDecode)?\b/.test(dict)));
  }

  return out;
};

export const extractPdfText = (bytes: Uint8Array): string => {
  if (!bytes || bytes.length === 0) throw new Error('PDF tidak valid: file kosong');

  const raw = new TextDecoder('latin1').decode(bytes);

  if (!raw.startsWith(PDF_MAGIC)) throw new Error('PDF tidak valid: magic bytes tidak ditemukan');

  const chunks: string[] = [];

  for (const stream of extractContentStreams(raw)) chunks.push(...extractTextsFromContent(stream));

  if (chunks.length === 0) chunks.push(...extractTextsFromContent(raw));

  const lines = normalizeExtractedLines(chunks.join('\n'));

  if (lines.length === 0) throw new Error('Gagal membaca teks dari PDF: tidak ada teks terbaca');

  return lines.join('\n');
};

export const MAX_PDF_PAGES = 10;

const UNPDF_TIMEOUT_MS = 15_000;

const COMMON_CV_TOKENS = [
  'experience',
  'pengalaman',
  'education',
  'pendidikan',
  'skills',
  'keahlian',
  'skill',
  'email',
  'phone',
  'telepon',
  'linkedin',
  'github',
  'university',
  'universitas',
  'school',
  'sekolah',
  'engineer',
  'developer',
  'manager',
  'project',
  'proyek',
  'jakarta',
  'indonesia',
  'professional',
  'profesional',
  'summary',
  'profile',
  'profil',
  'contact',
  'kontak',
  'work',
  'kerja',
  'software',
  'frontend',
  'backend',
  'react',
  'node',
  'javascript',
  'typescript',
  'resume',
  'curriculum',
  'vitae',
];

const EMAIL_PATTERN = /[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i;

const URL_PATTERN = /(linkedin|github|https?:\/\/|mailto:)/i;

const PHONE_PATTERN = /(\+62|08)\d[\d\s\-()]{7,}/;

const normalizeExtractedLines = (rawText: string): string[] =>
  rawText
    .split('\n')
    .map((line) => line.trim())
    .filter((line) => line.length > 0 && /[A-Za-z0-9]/.test(line));

const hasCvSignal = (text: string): boolean => {
  const alphaTokens = text.toLowerCase().match(/[a-z]{2,}/g) ?? [];

  if (alphaTokens.length < 10) return false;

  const tokenSet = new Set(alphaTokens);

  return (
    COMMON_CV_TOKENS.some((token) => tokenSet.has(token)) ||
    EMAIL_PATTERN.test(text) ||
    URL_PATTERN.test(text) ||
    PHONE_PATTERN.test(text)
  );
};

export const isPdfTextGarbled = (text: string): boolean => {
  if (!text || text.trim().length < 20) return true;

  const words = text.trim().split(/\s+/).filter(Boolean);

  if (words.length === 0) return true;

  const singleCharWords = words.filter((word) => /^[A-Za-z]$/.test(word)).length;

  if (words.length >= 20 && singleCharWords / words.length > 0.25) return true;

  if (text.length > 200 && !hasCvSignal(text)) return true;

  return false;
};

const withTimeout = <T>(promise: Promise<T>, message: string): Promise<T> => {
  let timer: ReturnType<typeof setTimeout> | undefined;

  const timeout = new Promise<never>((_, reject) => {
    timer = setTimeout(() => reject(new Error(message)), UNPDF_TIMEOUT_MS);
  });

  return Promise.race([promise, timeout]).finally(() => clearTimeout(timer));
};

const extractViaUnpdf = async (bytes: Uint8Array): Promise<string> => {
  const { extractText, getDocumentProxy } = await import('unpdf');

  const pdf = await withTimeout(
    getDocumentProxy(bytes, { maxImageSize: 16_777_216 }),
    'Gagal membaca teks dari PDF: waktu ekstraksi habis'
  );

  try {
    if (pdf.numPages > MAX_PDF_PAGES) {
      throw new Error(`Gagal membaca teks dari PDF: halaman melebihi ${MAX_PDF_PAGES}`);
    }

    const result = await withTimeout(
      extractText(pdf, { mergePages: true }),
      'Gagal membaca teks dari PDF: waktu ekstraksi habis'
    );

    const merged = Array.isArray(result.text) ? result.text.join('\n') : result.text;
    const lines = normalizeExtractedLines(merged);

    if (lines.length === 0) throw new Error('Gagal membaca teks dari PDF: tidak ada teks terbaca');

    return lines.join('\n');
  } finally {
    await pdf.loadingTask.destroy().catch(() => undefined);
  }
};

export const extractPdfTextWithFallback = async (bytes: Uint8Array): Promise<string> => {
  if (!bytes || bytes.length === 0) throw new Error('PDF tidak valid: file kosong');

  let fastText: string | null = null;

  try {
    fastText = extractPdfText(bytes);
  } catch (fastError) {
    const message = fastError instanceof Error ? fastError.message : '';

    if (/magic bytes/i.test(message)) throw fastError;

    fastText = null;
  }

  if (fastText && !isPdfTextGarbled(fastText)) return fastText;

  const slowText = await extractViaUnpdf(bytes);

  if (!isPdfTextGarbled(slowText)) return slowText;

  throw new Error(
    'Gagal membaca teks dari PDF: teks tidak terbaca (font subset / hasil scan?). Coba export ulang sebagai PDF teks.'
  );
};

type ChatCompletionResponse = {
  choices?: { message?: { content?: string } }[];
  error?: { message?: string };
};

const buildPrompt = (cvText: string): string =>
  [
    'Ekstrak CV berikut menjadi JSON profil.',
    'Kembalikan HANYA JSON valid tanpa markdown, tanpa penjelasan.',
    'Skema: { fullName?, headline?, summary?, experience: [{ company, title, start, end?, bullets: string[] }], education: [{ school, degree, start, end? }], skills: string[], contact: { email?, phone?, location?, links?: string[] } }.',
    'Aturan: Jangan kembalikan null. Jika field tidak ada, gunakan string kosong "". Untuk contact.links, hanya kembalikan URL valid (https://...), jika tidak ada URL valid kembalikan [].',
    '',
    'CV:',
    cvText,
  ].join('\n');

const getLlmConfig = (): { apiKey: string; baseUrl: string; model: string } => {
  const apiKey = process.env.LLM_API_KEY;
  const baseUrl = process.env.LLM_BASE_URL;
  const model = process.env.LLM_MODEL_PDF_PARSING;

  if (!apiKey?.trim()) throw new Error('LLM API key belum dikonfigurasi');
  if (!baseUrl?.trim()) throw new Error('LLM base URL belum dikonfigurasi');
  if (!model?.trim()) throw new Error('LLM model belum dikonfigurasi');

  return { apiKey, baseUrl, model };
};

const sanitizeProfileJson = (json: unknown): unknown => {
  if (json == null || typeof json !== 'object') return json;

  const obj = json as Record<string, unknown>;

  for (const key of ['fullName', 'headline', 'summary'] as const) {
    const val = obj[key];

    if (val == null || val === false || val === 0) {
      obj[key] = '';
    } else if (typeof val !== 'string') {
      obj[key] = String(val).trim();
    } else {
      obj[key] = val.trim();
    }
  }

  if (!Array.isArray(obj.experience)) obj.experience = [];
  if (!Array.isArray(obj.education)) obj.education = [];

  if (Array.isArray(obj.skills)) {
    obj.skills = (obj.skills as unknown[])
      .filter((v) => typeof v === 'string' && v.trim().length > 0)
      .map((v) => (v as string).trim());
  } else {
    obj.skills = [];
  }

  if (obj.contact == null || typeof obj.contact !== 'object') {
    obj.contact = {};
  } else {
    const contact = obj.contact as Record<string, unknown>;

    for (const k of ['email', 'phone', 'location'] as const) {
      const v = contact[k];

      if (v == null || (typeof v === 'string' && v.trim() === '')) {
        delete contact[k];
      } else if (typeof v === 'string') {
        const trimmed = v.trim();

        if (k === 'email' && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) {
          delete contact[k];
        } else {
          contact[k] = trimmed;
        }
      } else {
        contact[k] = String(v).trim();
      }
    }

    if (Array.isArray(contact.links)) {
      contact.links = (contact.links as unknown[])
        .filter((v) => typeof v === 'string' && v.trim().length > 0)
        .map((v) => (v as string).trim())
        .filter((v) => {
          try {
            const url = new URL(v);

            return url.protocol === 'http:' || url.protocol === 'https:';
          } catch {
            return false;
          }
        });
    } else {
      contact.links = [];
    }
  }

  if (Array.isArray(obj.experience)) {
    obj.experience = (obj.experience as unknown[])
      .map((item) => {
        if (typeof item !== 'object' || item == null) return null;

        const exp = { ...(item as Record<string, unknown>) };

        for (const k of ['company', 'title', 'start', 'end'] as const) {
          const v = exp[k];

          if (v == null) {
            if (k === 'end') delete exp[k];
            else exp[k] = '';
          } else if (typeof v !== 'string') {
            exp[k] = String(v).trim();
          } else {
            exp[k] = v.trim();
          }

          if (exp[k] === '' && k === 'end') delete exp[k];
        }

        if (!Array.isArray(exp.bullets)) exp.bullets = [];
        else
          exp.bullets = (exp.bullets as unknown[])
            .filter((b) => typeof b === 'string' && b.trim().length > 0)
            .map((b) => (b as string).trim());

        return exp;
      })
      .filter(
        (item) =>
          item != null &&
          typeof (item as Record<string, unknown>).company === 'string' &&
          ((item as Record<string, unknown>).company as string).trim() !== '' &&
          typeof (item as Record<string, unknown>).title === 'string' &&
          ((item as Record<string, unknown>).title as string).trim() !== '' &&
          typeof (item as Record<string, unknown>).start === 'string' &&
          ((item as Record<string, unknown>).start as string).trim() !== ''
      );
  }

  if (Array.isArray(obj.education)) {
    obj.education = (obj.education as unknown[])
      .map((item) => {
        if (typeof item !== 'object' || item == null) return null;

        const edu = { ...(item as Record<string, unknown>) };

        for (const k of ['school', 'degree', 'start', 'end'] as const) {
          const v = edu[k];

          if (v == null) {
            if (k === 'end') delete edu[k];
            else edu[k] = '';
          } else if (typeof v !== 'string') {
            edu[k] = String(v).trim();
          } else {
            edu[k] = v.trim();
          }

          if (edu[k] === '' && k === 'end') delete edu[k];
        }

        return edu;
      })
      .filter(
        (item) =>
          item != null &&
          typeof (item as Record<string, unknown>).school === 'string' &&
          ((item as Record<string, unknown>).school as string).trim() !== '' &&
          typeof (item as Record<string, unknown>).degree === 'string' &&
          ((item as Record<string, unknown>).degree as string).trim() !== '' &&
          typeof (item as Record<string, unknown>).start === 'string' &&
          ((item as Record<string, unknown>).start as string).trim() !== ''
      );
  }

  return obj;
};

const parseLlmContent = (content: string | undefined): ProfileParsed => {
  if (!content?.trim()) throw new Error('Gagal mem-parse CV: respons LLM kosong');

  let json: unknown;

  try {
    const fenced = content.trim().match(/```(?:json)?\s*([\s\S]*?)```/i);

    json = JSON.parse(fenced ? fenced[1].trim() : content.trim());
  } catch {
    throw new Error('Gagal mem-parse CV: LLM tidak mengembalikan JSON valid');
  }

  const sanitized = sanitizeProfileJson(json);

  const parsed = profileSchema.safeParse(sanitized);

  if (!parsed.success) throw new Error('Gagal mem-parse CV: hasil LLM tidak sesuai skema profil');

  return parsed.data;
};

export const parseCvText = async (cvText: string): Promise<ProfileParsed> => {
  if (!cvText || cvText.trim().length === 0) throw new Error('Teks CV kosong: tidak ada yang bisa di-parse');

  const { apiKey, baseUrl, model } = getLlmConfig();

  const response = await fetch(`${baseUrl}/chat/completions`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model,
      temperature: 0,
      response_format: { type: 'json_object' },
      messages: [
        { role: 'system', content: 'Kamu ekstraktor CV ke JSON. Balas hanya JSON valid.' },
        { role: 'user', content: buildPrompt(cvText) },
      ],
    }),
  });

  const body = (await response.json().catch(() => ({}))) as ChatCompletionResponse;

  if (!response.ok) throw new Error(`Gagal mem-parse CV: ${body.error?.message || `status ${response.status}`}`);

  return parseLlmContent(body.choices?.[0]?.message?.content);
};
