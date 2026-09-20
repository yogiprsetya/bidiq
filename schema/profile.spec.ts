import { describe, expect, it } from 'vitest';
import { profileContactSchema, profileEducationSchema, profileExperienceSchema, profileSchema } from './profile';

describe('profileExperienceSchema', () => {
  it('accepts valid experience', () => {
    const result = profileExperienceSchema.safeParse({
      company: 'Acme',
      title: 'Engineer',
      location: 'Jakarta',
      start: '2022-01',
      bullets: ['Built X'],
    });

    expect(result.success).toBe(true);
  });

  it('rejects missing company', () => {
    const result = profileExperienceSchema.safeParse({
      company: '',
      title: 'Engineer',
      location: 'Jakarta',
      start: '2022-01',
      bullets: [],
    });

    expect(result.success).toBe(false);
  });

  it('rejects missing location', () => {
    const result = profileExperienceSchema.safeParse({
      company: 'Acme',
      title: 'Engineer',
      start: '2022-01',
      bullets: [],
    });

    expect(result.success).toBe(false);
  });

  it('accepts optional end', () => {
    const result = profileExperienceSchema.safeParse({
      company: 'Acme',
      title: 'Engineer',
      location: 'Jakarta',
      start: '2022-01',
      end: '2023-01',
      bullets: [],
    });

    expect(result.success).toBe(true);
    if (result.success) expect(result.data.end).toBe('2023-01');
  });
});

describe('profileEducationSchema', () => {
  it('accepts valid education', () => {
    const result = profileEducationSchema.safeParse({
      school: 'UI',
      degree: 'S1',
      location: 'Jakarta',
      start: '2018',
    });

    expect(result.success).toBe(true);
  });

  it('rejects missing school', () => {
    const result = profileEducationSchema.safeParse({
      school: '',
      degree: 'S1',
      location: 'Jakarta',
      start: '2018',
    });

    expect(result.success).toBe(false);
  });

  it('rejects missing location', () => {
    const result = profileEducationSchema.safeParse({
      school: 'UI',
      degree: 'S1',
      start: '2018',
    });

    expect(result.success).toBe(false);
  });
});

describe('profileContactSchema', () => {
  it('accepts valid contact', () => {
    const result = profileContactSchema.safeParse({
      email: 'a@b.com',
      phone: '0812',
      location: 'Jakarta',
      links: ['https://example.com'],
    });

    expect(result.success).toBe(true);
  });

  it('rejects invalid email', () => {
    const result = profileContactSchema.safeParse({ email: 'not-email' });

    expect(result.success).toBe(false);
  });

  it('rejects invalid url in links', () => {
    const result = profileContactSchema.safeParse({ links: ['not-a-url'] });

    expect(result.success).toBe(false);
  });

  it('rejects more than 2 links', () => {
    const result = profileContactSchema.safeParse({
      links: ['https://a.com', 'https://b.com', 'https://c.com'],
    });

    expect(result.success).toBe(false);
  });

  it('defaults to empty object', () => {
    const result = profileContactSchema.safeParse(undefined);

    expect(result.success).toBe(true);
    if (result.success) expect(result.data).toEqual({});
  });
});

describe('profileSchema', () => {
  it('accepts empty object with defaults', () => {
    const result = profileSchema.safeParse({});

    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.experience).toEqual([]);
      expect(result.data.education).toEqual([]);
      expect(result.data.skills).toEqual([]);
      expect(result.data.contact).toEqual({});
    }
  });

  it('accepts full valid profile', () => {
    const result = profileSchema.safeParse({
      fullName: 'Budi',
      headline: 'Engineer',
      summary: 'Summary text',
      experience: [{ company: 'Acme', title: 'Eng', location: 'Jakarta', start: '2020', bullets: ['Did X'] }],
      education: [{ school: 'UI', degree: 'S1', location: 'Depok', start: '2016', end: '2020' }],
      skills: ['TS', 'React'],
      contact: { email: 'budi@example.com' },
    });

    expect(result.success).toBe(true);
  });

  it('rejects too many skills', () => {
    const result = profileSchema.safeParse({
      skills: Array.from({ length: 51 }, (_, i) => `skill-${i}`),
    });

    expect(result.success).toBe(false);
  });

  it('rejects headline too long', () => {
    const result = profileSchema.safeParse({ headline: 'a'.repeat(256) });

    expect(result.success).toBe(false);
  });

  it('rejects invalid experience entry', () => {
    const result = profileSchema.safeParse({
      experience: [{ company: '', title: '', start: '' }],
    });

    expect(result.success).toBe(false);
  });
});
