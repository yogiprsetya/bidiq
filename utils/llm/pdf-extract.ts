import { inflateSync } from 'node:zlib';

export const MAX_DECOMPRESSED_BYTES = 2 * 1024 * 1024;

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

    const inflated = new TextDecoder('latin1').decode(
      inflateSync(bytes, { maxOutputLength: MAX_DECOMPRESSED_BYTES })
    );

    if (inflated.length > MAX_DECOMPRESSED_BYTES) {
      throw new Error('Gagal membaca teks dari PDF: hasil dekompresi melebihi batas');
    }

    return inflated;
  } catch (error) {
    if (error instanceof Error && /melebihi batas|maxOutputLength/i.test(error.message)) throw error;

    return streamStr;
  }
};

const extractContentStreams = (raw: string): string[] => {
  const out: string[] = [];
  // PDF spec mewajibkan EOL setelah `stream`, tapi file di lapangan kadang tanpa EOL.
  // Pakai EOL opsional agar tetap kebaca; dict window 5000 untuk /Filter jauh di atas.
  const re = /stream(?:\r\n|\n|\r)?([\s\S]*?)[\r\n]+endstream/g;
  let m: RegExpExecArray | null;

  while ((m = re.exec(raw)) !== null) {
    const dict = raw.slice(Math.max(0, m.index - 5000), m.index);

    out.push(decodeContentStream(m[1], /\/Fl(ateDecode)?\b/.test(dict)));
  }

  return out;
};

export const normalizeExtractedLines = (rawText: string): string[] =>
  rawText
    .split('\n')
    .map((line) => line.trim())
    .filter((line) => line.length > 0 && /[A-Za-z0-9]/.test(line));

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
