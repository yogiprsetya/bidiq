import { describe, expect, it } from 'vitest';

import type { Cv, Profile } from '~/db/schema';
import { buildGenerateCvPrompt, GENERATE_CV_PROMPT_VERSION } from './generate-cv-prompt';

const PROFILE = {
  userId: '11111111-1111-4111-8111-111111111111',
  fullName: 'Yogi Prasetya',
  headline: 'Frontend Engineer',
  summary: '7 years frontend experience',
  experience: [
    {
      company: 'Telkom',
      title: 'Senior Frontend Engineer',
      location: 'Jakarta',
      start: '2020',
      end: '2022',
      bullets: ['Led design system'],
    },
  ],
  education: [
    {
      school: 'Esa Unggul University',
      degree: 'Informatics',
      location: 'Jakarta Barat',
      start: '2016',
      end: '2021',
    },
  ],
  skills: ['React', 'TypeScript'],
  contact: { email: 'yogi@test.com', phone: '+62 812 3456 7890' },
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
    expect(GENERATE_CV_PROMPT_VERSION).toBe('v3');
  });

  it('keeps the multi-step resume writer prompt', () => {
    const prompt = buildGenerateCvPrompt({ profile: PROFILE, cv: CV, schemaHint: '{"summary":"string"}' });

    expect(prompt).toContain('Act as a senior hiring manager and professional resume writer');
    expect(prompt).toContain('STEP 1: Analyze the Job');
    expect(prompt).toContain('STEP 3: Write the Resume');
    expect(prompt).toContain('JOB TITLE: Frontend Engineer at Acme');
    expect(prompt).toContain('JOB DESCRIPTION: React, TypeScript, design systems');
    expect(prompt).toContain('Nama: Yogi Prasetya');
    expect(prompt).toContain('Kontak: yogi@test.com | +62 812 3456 7890');
    expect(prompt).toContain('Schema:');
    expect(prompt).toContain('{"summary":"string"}');
  });

  it('renders profile as readable lines instead of raw JSON', () => {
    const prompt = buildGenerateCvPrompt({ profile: PROFILE, cv: CV, schemaHint: '{}' });

    expect(prompt).toContain('Pengalaman:');
    expect(prompt).toContain('- Senior Frontend Engineer @ Telkom · Jakarta (2020 - 2022)');
    expect(prompt).toContain('    - Led design system');
    expect(prompt).toContain('Pendidikan:');
    expect(prompt).toContain('- Informatics @ Esa Unggul University · Jakarta Barat (2016 - 2021)');
    expect(prompt).toContain('Skills: React, TypeScript');
    expect(prompt).not.toContain('"company"');
  });

  it('includes link labels with urls in the contact line', () => {
    const withLinks = {
      ...PROFILE,
      contact: { email: 'yogi@test.com', links: [{ link: 'https://github.com/yogi', label: 'GitHub' }] },
    } as unknown as Profile;

    const prompt = buildGenerateCvPrompt({ profile: withLinks, cv: CV, schemaHint: '{}' });

    expect(prompt).toContain('yogi@test.com | GitHub: https://github.com/yogi');
  });

  it('omits empty profile fields', () => {
    const sparse = { ...PROFILE, education: [], contact: {} } as unknown as Profile;

    const prompt = buildGenerateCvPrompt({ profile: sparse, cv: CV, schemaHint: '{}' });

    expect(prompt).not.toContain('Pendidikan:');
    expect(prompt).not.toContain('Kontak:');
  });

  it('holds no dead placeholder tokens', () => {
    const prompt = buildGenerateCvPrompt({ profile: PROFILE, cv: CV, schemaHint: '{}' });

    expect(prompt).not.toContain('[INDUSTRY/FIELD]');
    expect(prompt).not.toContain('[ENGLISH');
    expect(prompt).not.toContain('sesuaikan');
  });

  it('includes the humanizer writing rules', () => {
    const prompt = buildGenerateCvPrompt({ profile: PROFILE, cv: CV, schemaHint: '{}' });

    expect(prompt).toContain('WRITING RULES');
    expect(prompt).toContain('must read like a human wrote it, not an AI');
    expect(prompt).toContain('No em dashes');
    expect(prompt).toContain('No forced triads');
    expect(prompt).toContain('Vary sentence length');
  });

  it('returns placeholder when profile is missing', () => {
    const prompt = buildGenerateCvPrompt({ profile: null, cv: CV, schemaHint: '{}' });

    expect(prompt).toBe('Profil kandidat: (belum diisi)');
  });
});
