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
      links: [{ link: 'https://example.com', label: 'Web' }],
    });

    expect(result.success).toBe(true);
  });

  it('rejects invalid email', () => {
    const result = profileContactSchema.safeParse({ email: 'not-email' });

    expect(result.success).toBe(false);
  });

  it('rejects invalid url in links', () => {
    const result = profileContactSchema.safeParse({ links: [{ link: 'not-a-url', label: 'Web' }] });

    expect(result.success).toBe(false);
  });

  it('rejects non-http(s) links', () => {
    const result = profileContactSchema.safeParse({ links: [{ link: 'javascript:alert(1)', label: 'X' }] });

    expect(result.success).toBe(false);
  });

  it('rejects empty label', () => {
    const result = profileContactSchema.safeParse({ links: [{ link: 'https://a.com', label: ' ' }] });

    expect(result.success).toBe(false);
  });

  it('rejects label longer than 50 chars', () => {
    const result = profileContactSchema.safeParse({ links: [{ link: 'https://a.com', label: 'x'.repeat(51) }] });

    expect(result.success).toBe(false);
  });

  it('accepts exactly 3 links and rejects 4', () => {
    const item = (n: number) => ({ link: `https://a${n}.com`, label: `L${n}` });

    expect(profileContactSchema.safeParse({ links: [item(1), item(2), item(3)] }).success).toBe(true);
    expect(profileContactSchema.safeParse({ links: [item(1), item(2), item(3), item(4)] }).success).toBe(false);
  });

  it('upgrades legacy string links to { link, label }', () => {
    const result = profileContactSchema.safeParse({ links: ['https://github.com/yogi'] });

    expect(result.success).toBe(true);
    if (result.success)
      expect(result.data.links).toEqual([{ link: 'https://github.com/yogi', label: 'github.com' }]);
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
