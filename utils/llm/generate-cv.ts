import { z } from 'zod';

import { getErrorMessage, httpClient } from '~/config/http-client';
import type { Cv, Profile } from '~/db/schema';
import { buildGenerateCvPrompt } from './generate-cv-prompt';

const cvGeneratedContentSchema = z.object({
  summary: z.string().min(1).max(5000),
  experience: z
    .array(
      z.object({
        company: z.string().min(1).max(255),
        title: z.string().min(1).max(255),
        location: z.string().min(1, 'Location is required').max(255),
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

const schemaLlmResponse = `
{
  "summary": "string, max 55 words",
  "experience": [
    {
      "company": "string",
      "title": "string",
      "location": "string, required, city or country where the role was based",
      "start": "string, e.g. 2020",
      "end": "string, optional, e.g. 2022",
      "bullets": ["string, max 500 characters", "..."]
    }
  ],
  "skills": ["string", "..."]
}`;

const toTrimmed = (value: unknown): string => String(value ?? '').trim();

const cleanStrings = (value: unknown): string[] => {
  if (!Array.isArray(value)) return [];

  return (value as unknown[])
    .filter((item): item is string => typeof item === 'string' && item.trim() !== '')
    .map((item) => item.trim());
};

const hasUsableSummary = (candidate: unknown): candidate is Record<string, unknown> => {
  if (candidate == null || typeof candidate !== 'object' || Array.isArray(candidate)) return false;

  const summary = (candidate as Record<string, unknown>).summary;

  return typeof summary === 'string' && summary.trim() !== '';
};

const sanitizeExperienceItem = (item: unknown): Record<string, unknown> | null => {
  if (typeof item !== 'object' || item === null) return null;

  const exp = { ...(item as Record<string, unknown>) };

  exp.company = toTrimmed(exp.company);
  exp.title = toTrimmed(exp.title);
  exp.location = toTrimmed(exp.location);
  exp.start = toTrimmed(exp.start);

  const end = toTrimmed(exp.end);

  if (!end) delete exp.end;
  else exp.end = end;

  exp.bullets = cleanStrings(exp.bullets);

  if (!exp.company || !exp.title || !exp.location || !exp.start) return null;

  return exp;
};

const unwrapGeneratedJson = (json: unknown): unknown => {
  if (json == null || typeof json !== 'object' || Array.isArray(json)) return json;

  const obj = json as Record<string, unknown>;
  const candidates = [obj.resume, obj.data, obj.result, obj.cv, obj.content];

  for (const candidate of candidates) {
    if (hasUsableSummary(candidate)) return candidate;
  }

  return json;
};

const sanitizeGeneratedJson = (json: unknown): unknown => {
  const unwrapped = unwrapGeneratedJson(json);

  if (unwrapped == null || typeof unwrapped !== 'object') return unwrapped;

  const obj = unwrapped as Record<string, unknown>;

  obj.summary = toTrimmed(obj.summary);

  obj.experience = Array.isArray(obj.experience)
    ? (obj.experience as unknown[]).map(sanitizeExperienceItem).filter((item) => item !== null)
    : [];

  obj.skills = cleanStrings(obj.skills);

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

  let body: ChatCompletionResponse;

  try {
    body = await httpClient.post<ChatCompletionResponse>(
      `${baseUrl}/chat/completions`,
      {
        model,
        temperature: 0.2,
        response_format: { type: 'json_object' },
        messages: [
          {
            role: 'system',
            content: `Output must be parseable by JSON.parse() with zero modification, Schema: ${schemaLlmResponse}`,
          },
          {
            role: 'user',
            content: buildGenerateCvPrompt({
              profile: input.profile,
              cv: input.cv,
              schemaHint: schemaLlmResponse,
            }),
          },
        ],
      },
      {
        headers: { Authorization: `Bearer ${apiKey}` },
      }
    );
  } catch (error) {
    throw new Error(`Gagal generate CV: ${getErrorMessage(error)}`);
  }

  return parseLlmContent(body.choices?.[0]?.message?.content);
};
