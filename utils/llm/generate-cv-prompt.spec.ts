import { describe, expect, it } from 'vitest';

import type { Cv, Profile } from '~/db/schema';
import { buildGenerateCvPrompt, GENERATE_CV_PROMPT_VERSION } from './generate-cv-prompt';

const PROFILE = {
  userId: '11111111-1111-4111-8111-111111111111',
  fullName: 'Yogi Prasetya',
  headline: 'Frontend Engineer',
  summary: '7 years frontend experience',
  experience: [],
  education: [],
  skills: ['React'],
  contact: {},
  updatedAt: new Date('2024-01-01T00:00:00Z'),
} as unknown as Profile;

const CV = {
  id: '33333333-3333-4333-8333-333333333333',
  userId: PROFILE.userId,
  jobTitle: 'Frontend Engineer',
  company: 'Acme',
  jobLink: null,
  jobRequirement: 'React, TypeScript, design systems',
  generatedContent: null,
  status: 'draft',
  createdAt: new Date('2024-01-01T00:00:00Z'),
  updatedAt: new Date('2024-01-01T00:00:00Z'),
} as unknown as Cv;

describe('buildGenerateCvPrompt', () => {
  it('exposes a stable prompt version', () => {
    expect(GENERATE_CV_PROMPT_VERSION).toBe('v1');
  });

  it('keeps the multi-step resume writer prompt', () => {
    const prompt = buildGenerateCvPrompt({ profile: PROFILE, cv: CV, schemaHint: '{ summary }' });

    expect(prompt).toContain('Act as a senior hiring manager and professional resume writer');
    expect(prompt).toContain('STEP 1 — Analyze the Job');
    expect(prompt).toContain('STEP 5 — Output');
    expect(prompt).toContain('JOB TITLE: Frontend Engineer at Acme');
    expect(prompt).toContain('JOB DESCRIPTION: React, TypeScript, design systems');
    expect(prompt).toContain('Nama: Yogi Prasetya');
    expect(prompt).toContain('Skema: { summary }');
  });

  it('returns placeholder when profile is missing', () => {
    const prompt = buildGenerateCvPrompt({ profile: null, cv: CV, schemaHint: '{ summary }' });

    expect(prompt).toBe('Profil kandidat: (belum diisi)');
  });
});
