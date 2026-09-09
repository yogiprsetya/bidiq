import { profileSchema } from '~/schema/profile';

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const toCleanString = (value: unknown): string => {
  if (value == null || value === false || value === 0) return '';

  return String(value).trim();
};

const cleanStringList = (value: unknown): string[] => {
  if (!Array.isArray(value)) return [];

  return (value as unknown[])
    .filter((v) => typeof v === 'string' && v.trim().length > 0)
    .map((v) => (v as string).trim());
};

const cleanHttpLinks = (value: unknown): string[] =>
  cleanStringList(value).filter((v) => {
    try {
      const url = new URL(v);

      return url.protocol === 'http:' || url.protocol === 'https:';
    } catch {
      return false;
    }
  });

const cleanContact = (value: unknown): Record<string, unknown> => {
  if (value == null || typeof value !== 'object') return {};

  const contact = value as Record<string, unknown>;
  const out: Record<string, unknown> = {};

  for (const key of ['phone', 'location'] as const) {
    const cleaned = toCleanString(contact[key]);

    if (cleaned) out[key] = cleaned;
  }

  const email = toCleanString(contact.email);

  if (email && EMAIL_PATTERN.test(email)) out.email = email;

  out.links = cleanHttpLinks(contact.links);

  return out;
};

const cleanExperience = (value: unknown): Record<string, unknown>[] => {
  if (!Array.isArray(value)) return [];

  return (value as unknown[])
    .filter((item): item is Record<string, unknown> => typeof item === 'object' && item !== null)
    .map((item) => {
      const cleaned: Record<string, unknown> = {
        company: toCleanString(item.company),
        title: toCleanString(item.title),
        start: toCleanString(item.start),
        bullets: cleanStringList(item.bullets),
      };
      const end = toCleanString(item.end);

      if (end) cleaned.end = end;

      return cleaned;
    })
    .filter((item) => item.company !== '' && item.title !== '' && item.start !== '');
};

const cleanEducation = (value: unknown): Record<string, unknown>[] => {
  if (!Array.isArray(value)) return [];

  return (value as unknown[])
    .filter((item): item is Record<string, unknown> => typeof item === 'object' && item !== null)
    .map((item) => {
      const cleaned: Record<string, unknown> = {
        school: toCleanString(item.school),
        degree: toCleanString(item.degree),
        start: toCleanString(item.start),
      };
      const end = toCleanString(item.end);

      if (end) cleaned.end = end;

      return cleaned;
    })
    .filter((item) => item.school !== '' && item.degree !== '' && item.start !== '');
};

export const sanitizeProfileJson = (json: unknown): unknown => {
  if (json == null || typeof json !== 'object') return json;

  const obj = json as Record<string, unknown>;

  return {
    ...obj,
    fullName: toCleanString(obj.fullName),
    headline: toCleanString(obj.headline),
    summary: toCleanString(obj.summary),
    experience: cleanExperience(obj.experience),
    education: cleanEducation(obj.education),
    skills: cleanStringList(obj.skills),
    contact: cleanContact(obj.contact),
  };
};

export const parseSanitizedProfile = (json: unknown) => profileSchema.safeParse(sanitizeProfileJson(json));
