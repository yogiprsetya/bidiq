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
