import { describe, expect, it } from 'vitest';
import { z } from 'zod';
import { zodDetails, zodFieldErrors } from './validate';

const parseInvalid = (schema: z.ZodTypeAny, value: unknown) => {
  const result = schema.safeParse(value);

  if (result.success) throw new Error('expected parse to fail');

  return result.error;
};

describe('zodFieldErrors', () => {
  it('maps issues to field keys', () => {
    const error = parseInvalid(z.object({ name: z.string().min(1, 'Name is required') }), { name: '' });

    expect(zodFieldErrors(error)).toEqual({ name: 'Name is required' });
  });

  it('joins nested paths with dots', () => {
    const error = parseInvalid(z.object({ contact: z.object({ email: z.string().email('Invalid email') }) }), {
      contact: { email: 'nope' },
    });

    expect(zodFieldErrors(error)).toEqual({ 'contact.email': 'Invalid email' });
  });

  it('keeps the first message per field', () => {
    const error = parseInvalid(z.object({ age: z.number().min(0).max(10) }), { age: -1 });

    expect(zodFieldErrors(error)).toEqual({ age: 'Number must be greater than or equal to 0' });
  });
});

describe('zodDetails', () => {
  it('wraps field errors in a details object', () => {
    const error = parseInvalid(z.object({ name: z.string().min(1, 'Name is required') }), { name: '' });

    expect(zodDetails(error)).toEqual({ fieldErrors: { name: 'Name is required' } });
  });
});
