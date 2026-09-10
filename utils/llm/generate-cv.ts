import { z } from 'zod';

import type { Cv, Profile } from '~/db/schema';

const cvGeneratedContentSchema = z.object({
  summary: z.string().min(1).max(5000),
  experience: z
    .array(
      z.object({
        company: z.string().min(1).max(255),
        title: z.string().min(1).max(255),
        start: z.string().min(1).max(32),
        end: z.string().max(32).optional(),
        bullets: z.array(z.string().min(1).max(500)).max(20).default([]),
      })
    )
    .max(20)
    .default([]),
  skills: z.array(z.string().min(1).max(64)).max(50).default([]),
});

export type CvGeneratedContent = z.infer<typeof cvGeneratedContentSchema>;

type ChatCompletionResponse = {
  choices?: { message?: { content?: string } }[];
  error?: { message?: string };
};

const getLlmConfig = (): { apiKey: string; baseUrl: string; model: string } => {
  const apiKey = process.env.LLM_API_KEY;
  const baseUrl = process.env.LLM_BASE_URL;
  const model = process.env.LLM_MODEL_CV_GENERATION ?? process.env.LLM_MODEL_GENERATE ?? process.env.LLM_MODEL;

  if (!apiKey?.trim()) throw new Error('LLM API key belum dikonfigurasi');
  if (!baseUrl?.trim()) throw new Error('LLM base URL belum dikonfigurasi');
  if (!model?.trim()) throw new Error('LLM model belum dikonfigurasi');

  return { apiKey, baseUrl, model };
};

const buildPrompt = (profile: Profile | null, cv: Cv): string => {
  const profilePart = profile
    ? [
        `Profil kandidat:`,
        `Nama: ${profile.fullName ?? ''}`,
        `Headline: ${profile.headline ?? ''}`,
        `Ringkasan: ${profile.summary ?? ''}`,
        `Pengalaman: ${JSON.stringify(profile.experience ?? [])}`,
        `Pendidikan: ${JSON.stringify(profile.education ?? [])}`,
        `Skills: ${JSON.stringify(profile.skills ?? [])}`,
        `Kontak: ${JSON.stringify(profile.contact ?? {})}`,
      ].join('\n')
    : 'Profil kandidat: (belum diisi)';

  return [
    'Buat konten CV yang dipersonalisasi untuk lamaran berikut.',
    'Kembalikan HANYA JSON valid tanpa markdown, tanpa penjelasan.',
    'Skema: { summary: string, experience: [{ company, title, start, end?, bullets: string[] }], skills: string[] }.',
    'Aturan: summary harus ringkas dan tailored ke job requirement. experience bullets harus relevan dengan requirement. skills harus subset yang relevan.',
    '',
    profilePart,
    '',
    `Lowongan: ${cv.jobTitle} di ${cv.company}`,
    `Link: ${cv.jobLink ?? '-'}`,
    `Requirement: ${cv.jobRequirement}`,
  ].join('\n');
};

const sanitizeGeneratedJson = (json: unknown): unknown => {
  if (json == null || typeof json !== 'object') return json;

  const obj = json as Record<string, unknown>;

  if (typeof obj.summary !== 'string') obj.summary = String(obj.summary ?? '').trim();
  else obj.summary = obj.summary.trim();

  if (!Array.isArray(obj.experience)) obj.experience = [];
  else {
    obj.experience = (obj.experience as unknown[])
      .filter((item): item is Record<string, unknown> => typeof item === 'object' && item !== null)
      .map((item) => {
        const exp = { ...(item as Record<string, unknown>) };

        for (const k of ['company', 'title', 'start'] as const) {
          const v = exp[k];

          if (typeof v !== 'string') exp[k] = String(v ?? '').trim();
          else exp[k] = v.trim();
        }

        const end = exp.end;

        if (end == null || (typeof end === 'string' && end.trim() === '')) delete exp.end;
        else if (typeof end !== 'string') exp.end = String(end).trim();
        else exp.end = end.trim();

        if (!Array.isArray(exp.bullets)) exp.bullets = [];
        else
          exp.bullets = (exp.bullets as unknown[])
            .filter((b) => typeof b === 'string' && b.trim().length > 0)
            .map((b) => (b as string).trim());

        return exp;
      })
      .filter(
        (item) =>
          typeof (item as Record<string, unknown>).company === 'string' &&
          ((item as Record<string, unknown>).company as string).trim() !== '' &&
          typeof (item as Record<string, unknown>).title === 'string' &&
          ((item as Record<string, unknown>).title as string).trim() !== '' &&
          typeof (item as Record<string, unknown>).start === 'string' &&
          ((item as Record<string, unknown>).start as string).trim() !== ''
      );
  }

  if (!Array.isArray(obj.skills)) obj.skills = [];
  else
    obj.skills = (obj.skills as unknown[])
      .filter((v) => typeof v === 'string' && v.trim().length > 0)
      .map((v) => (v as string).trim());

  return obj;
};

const parseLlmContent = (content: string | undefined): CvGeneratedContent => {
  if (!content?.trim()) throw new Error('Gagal generate CV: respons LLM kosong');

  let json: unknown;

  try {
    const fenced = content.trim().match(/```(?:json)?\s*([\s\S]*?)```/i);

    json = JSON.parse(fenced ? fenced[1].trim() : content.trim());
  } catch {
    throw new Error('Gagal generate CV: LLM tidak mengembalikan JSON valid');
  }

  const sanitized = sanitizeGeneratedJson(json);
  const parsed = cvGeneratedContentSchema.safeParse(sanitized);

  if (!parsed.success) throw new Error('Gagal generate CV: hasil LLM tidak sesuai skema');

  return parsed.data;
};

export const generateCvContent = async (input: {
  profile: Profile | null;
  cv: Cv;
}): Promise<CvGeneratedContent> => {
  const { apiKey, baseUrl, model } = getLlmConfig();

  const response = await fetch(`${baseUrl}/chat/completions`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model,
      temperature: 0.2,
      response_format: { type: 'json_object' },
      messages: [
        { role: 'system', content: 'Kamu penulis CV profesional. Balas hanya JSON valid.' },
        { role: 'user', content: buildPrompt(input.profile, input.cv) },
      ],
    }),
  });

  const body = (await response.json().catch(() => ({}))) as ChatCompletionResponse;

  if (!response.ok) throw new Error(`Gagal generate CV: ${body.error?.message || `status ${response.status}`}`);

  return parseLlmContent(body.choices?.[0]?.message?.content);
};
