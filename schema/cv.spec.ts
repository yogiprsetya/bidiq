import { describe, expect, it } from 'vitest';
import { cvGeneratedContentSchema, cvPatchSchema, cvStatusEnum } from './cv';

const validStatuses = ['draft', 'generated', 'applied', 'interview', 'reject', 'ghosting'] as const;

const BASE_GENERATED_CONTENT = {
  summary: 'Experienced frontend engineer',
  experience: [],
  skills: ['React'],
};

describe('cvGeneratedContentSchema — headline', () => {
  it('accepts content without headline (optional)', () => {
    const result = cvGeneratedContentSchema.safeParse(BASE_GENERATED_CONTENT);

    expect(result.success).toBe(true);
    expect(result.data?.headline).toBeUndefined();
  });

  it('accepts a valid headline up to 32 characters', () => {
    const result = cvGeneratedContentSchema.safeParse({
      ...BASE_GENERATED_CONTENT,
      headline: 'Frontend Engineer | React',
    });

    expect(result.success).toBe(true);
    expect(result.data?.headline).toBe('Frontend Engineer | React');
  });

  it('rejects headline longer than 32 characters', () => {
    const result = cvGeneratedContentSchema.safeParse({
      ...BASE_GENERATED_CONTENT,
      headline: 'A'.repeat(33),
    });

    expect(result.success).toBe(false);
  });

  it('rejects empty string headline', () => {
    const result = cvGeneratedContentSchema.safeParse({
      ...BASE_GENERATED_CONTENT,
      headline: '',
    });

    expect(result.success).toBe(false);
  });

  it('accepts headline exactly 32 characters', () => {
    const result = cvGeneratedContentSchema.safeParse({
      ...BASE_GENERATED_CONTENT,
      headline: 'A'.repeat(32),
    });

    expect(result.success).toBe(true);
  });
});

describe('cvStatusEnum', () => {
  it('accepts all 6 valid statuses', () => {
    for (const status of validStatuses) {
      const result = cvStatusEnum.safeParse(status);

      expect(result.success).toBe(true);
    }
  });

  it('rejects invalid status', () => {
    const result = cvStatusEnum.safeParse('foo');

    expect(result.success).toBe(false);
  });

  it('rejects empty string', () => {
    const result = cvStatusEnum.safeParse('');

    expect(result.success).toBe(false);
  });
});

describe('cvPatchSchema', () => {
  it('accepts valid { status: applied }', () => {
    const result = cvPatchSchema.safeParse({ status: 'applied' });

    expect(result.success).toBe(true);
  });

  it('accepts each valid status via patch schema', () => {
    for (const status of validStatuses) {
      const result = cvPatchSchema.safeParse({ status });

      expect(result.success).toBe(true);
    }
  });

  it('rejects { status: foo }', () => {
    const result = cvPatchSchema.safeParse({ status: 'foo' });

    expect(result.success).toBe(false);
  });

  it('rejects empty object {}', () => {
    const result = cvPatchSchema.safeParse({});

    expect(result.success).toBe(false);
  });

  it('rejects missing status field', () => {
    const result = cvPatchSchema.safeParse({ status: undefined });

    expect(result.success).toBe(false);
  });
});
