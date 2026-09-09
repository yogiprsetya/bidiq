import { profileSchema, type ProfileParsed } from '~/schema/profile';

export const MAX_CV_UPLOAD_BYTES = 5 * 1024 * 1024;

const PDF_MAGIC = '%PDF';

const PDF_TEXT_PATTERN = /\(([^()\\]*(?:\\.[^()\\]*)*)\)/g;

const unescapePdfString = (value: string): string =>
  value
    .replace(/\\n/g, '\n')
    .replace(/\\r/g, '\r')
    .replace(/\\t/g, '\t')
    .replace(/\\\(/g, '(')
    .replace(/\\\)/g, ')')
    .replace(/\\\\/g, '\\');

export const extractPdfText = (bytes: Uint8Array): string => {
  if (!bytes || bytes.length === 0) throw new Error('PDF tidak valid: file kosong');

  const raw = new TextDecoder('latin1').decode(bytes);

  if (!raw.startsWith(PDF_MAGIC)) throw new Error('PDF tidak valid: magic bytes tidak ditemukan');

  const matches = [...raw.matchAll(PDF_TEXT_PATTERN)].map((m) => unescapePdfString(m[1]).trim()).filter(Boolean);

  if (matches.length === 0) throw new Error('Gagal membaca teks dari PDF: tidak ada teks terbaca');

  return matches.join('\n');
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
    '',
    'CV:',
    cvText,
  ].join('\n');

export const parseCvText = async (cvText: string): Promise<ProfileParsed> => {
  if (!cvText || cvText.trim().length === 0) throw new Error('Teks CV kosong: tidak ada yang bisa di-parse');

  const apiKey = process.env.LLM_API_KEY;
  const baseUrl = process.env.LLM_BASE_URL;
  const model = process.env.LLM_MODEL_PDF_PARSING;

  if (!apiKey?.trim()) throw new Error('LLM API key belum dikonfigurasi');
  if (!baseUrl?.trim()) throw new Error('LLM base URL belum dikonfigurasi');
  if (!model?.trim()) throw new Error('LLM model belum dikonfigurasi');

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

  const content = body.choices?.[0]?.message?.content?.trim();

  if (!content) throw new Error('Gagal mem-parse CV: respons LLM kosong');

  let json: unknown;

  try {
    const fenced = content.match(/```(?:json)?\s*([\s\S]*?)```/i);

    json = JSON.parse(fenced ? fenced[1].trim() : content);
  } catch {
    throw new Error('Gagal mem-parse CV: LLM tidak mengembalikan JSON valid');
  }

  const parsed = profileSchema.safeParse(json);

  if (!parsed.success) throw new Error('Gagal mem-parse CV: hasil LLM tidak sesuai skema profil');

  return parsed.data;
};
