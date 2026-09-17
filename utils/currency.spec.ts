import { describe, expect, it } from 'vitest';
import { formatIdr, perCreditIdr } from './currency';

describe('formatIdr', () => {
  it('groups thousands with a period', () => {
    expect(formatIdr(25000)).toBe('25.000');
  });

  it('leaves amounts below one thousand unchanged', () => {
    expect(formatIdr(900)).toBe('900');
  });

  it('formats zero', () => {
    expect(formatIdr(0)).toBe('0');
  });
});

describe('perCreditIdr', () => {
  it('divides the amount by the credit count', () => {
    expect(perCreditIdr(25000, 5)).toBe(5000);
  });

  it('rounds to whole rupiah', () => {
    expect(perCreditIdr(50000, 12)).toBe(4167);
  });

  it('returns zero instead of dividing by zero', () => {
    expect(perCreditIdr(25000, 0)).toBe(0);
  });
});
