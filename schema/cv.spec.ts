import { describe, expect, it } from 'vitest';
import { cvListQuerySchema, cvPatchSchema, cvStatusEnum } from './cv';

const validStatuses = ['draft', 'generated', 'applied', 'interview', 'reject', 'ghosting'] as const;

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

describe('cvListQuerySchema', () => {
  it('accepts empty object', () => {
    const result = cvListQuerySchema.safeParse({});

    expect(result.success).toBe(true);
  });

  it('coerces string limit to number', () => {
    const result = cvListQuerySchema.safeParse({ limit: '3' });

    expect(result.success).toBe(true);
    expect(result.success && result.data.limit).toBe(3);
  });

  it('rejects limit below 1', () => {
    const result = cvListQuerySchema.safeParse({ limit: 0 });

    expect(result.success).toBe(false);
  });

  it('rejects limit above 50', () => {
    const result = cvListQuerySchema.safeParse({ limit: 51 });

    expect(result.success).toBe(false);
  });

  it('rejects non-numeric limit', () => {
    const result = cvListQuerySchema.safeParse({ limit: 'abc' });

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
