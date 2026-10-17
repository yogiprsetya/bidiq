import type { ProfileLink } from '~/db/schema';

export const MAX_PROFILE_LINKS = 3;
export const MAX_LINK_LABEL_LENGTH = 50;

const parseHttpUrl = (value: string): URL | null => {
  try {
    const url = new URL(value);

    return url.protocol === 'http:' || url.protocol === 'https:' ? url : null;
  } catch {
    return null;
  }
};

export const isHttpUrl = (value: string): boolean => parseHttpUrl(value.trim()) !== null;

const hostLabel = (url: URL): string => url.hostname.replace(/^www\./, '');

// Maps legacy `string` entries to `{ link, label }`. Anything else, including
// unparseable strings, is passed through so strict validation can reject it.
export const upgradeLegacyLinks = (value: unknown): unknown => {
  if (!Array.isArray(value)) return value;

  return value.map((item) => {
    if (typeof item !== 'string') return item;

    const url = parseHttpUrl(item.trim());

    return url ? { link: item.trim(), label: hostLabel(url) } : item;
  });
};

// Lenient read path (DB rows, LLM output): upgrade legacy values, drop
// anything unusable, and cap the list instead of failing.
export const normalizeLinks = (value: unknown): ProfileLink[] => {
  const upgraded = upgradeLegacyLinks(value);

  if (!Array.isArray(upgraded)) return [];

  const links: ProfileLink[] = [];

  for (const item of upgraded) {
    if (item == null || typeof item !== 'object') continue;

    const { link, label } = item as Record<string, unknown>;

    if (typeof link !== 'string' || typeof label !== 'string') continue;

    const cleanLink = link.trim();
    const cleanLabel = label.trim().slice(0, MAX_LINK_LABEL_LENGTH);

    if (!cleanLabel || !parseHttpUrl(cleanLink)) continue;

    links.push({ link: cleanLink, label: cleanLabel });
  }

  return links.slice(0, MAX_PROFILE_LINKS);
};

// Editor read path: like normalizeLinks but keeps blank or half-filled rows
// so they stay editable while the user types.
export const readEditableLinks = (value: unknown): ProfileLink[] => {
  const upgraded = upgradeLegacyLinks(value);

  if (!Array.isArray(upgraded)) return [];

  return upgraded
    .filter((item): item is Record<string, unknown> => item != null && typeof item === 'object')
    .map((item) => ({
      link: typeof item.link === 'string' ? item.link : '',
      label: typeof item.label === 'string' ? item.label : '',
    }));
};
