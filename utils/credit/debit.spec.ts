import { beforeEach, describe, expect, it, vi } from 'vitest';

import { InsufficientCreditError, debitCredit, getCreditBalance } from './debit';

describe('getCreditBalance', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('returns 0 for empty ledger', async () => {
    const tx = {
      select: vi.fn().mockReturnValue({
        from: vi.fn().mockReturnValue({
          where: vi.fn().mockResolvedValue([]),
        }),
      }),
    } as unknown as Parameters<typeof getCreditBalance>[0];

    const balance = await getCreditBalance(tx, 'user-1');

    expect(balance).toBe(0);
  });

  it('sums delta values', async () => {
    const tx = {
      select: vi.fn().mockReturnValue({
        from: vi.fn().mockReturnValue({
          where: vi.fn().mockResolvedValue([{ delta: 6 }, { delta: -1 }, { delta: 2 }]),
        }),
      }),
    } as unknown as Parameters<typeof getCreditBalance>[0];

    const balance = await getCreditBalance(tx, 'user-1');

    expect(balance).toBe(7);
  });

  it('treats null delta as 0', async () => {
    const tx = {
      select: vi.fn().mockReturnValue({
        from: vi.fn().mockReturnValue({
          where: vi.fn().mockResolvedValue([{ delta: null }, { delta: 5 }]),
        }),
      }),
    } as unknown as Parameters<typeof getCreditBalance>[0];

    const balance = await getCreditBalance(tx, 'user-1');

    expect(balance).toBe(5);
  });
});

describe('debitCredit', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('throws InsufficientCreditError when balance < 1', async () => {
    const tx = {
      select: vi.fn().mockReturnValue({
        from: vi.fn().mockReturnValue({
          where: vi.fn().mockResolvedValue([]),
        }),
      }),
      insert: vi.fn(),
    } as unknown as Parameters<typeof debitCredit>[0];

    await expect(debitCredit(tx, 'user-1', 'cv-1')).rejects.toBeInstanceOf(InsufficientCreditError);
    expect(tx.insert).not.toHaveBeenCalled();
  });

  it('inserts -1 ledger entry when balance >= 1', async () => {
    const insertValues = vi.fn().mockResolvedValue([]);
    const tx = {
      select: vi.fn().mockReturnValue({
        from: vi.fn().mockReturnValue({
          where: vi.fn().mockResolvedValue([{ delta: 5 }]),
        }),
      }),
      insert: vi.fn().mockReturnValue({
        values: insertValues,
      }),
    } as unknown as Parameters<typeof debitCredit>[0];

    await debitCredit(tx, 'user-1', 'cv-1');

    expect(tx.insert).toHaveBeenCalledOnce();
    expect(insertValues).toHaveBeenCalledWith({
      userId: 'user-1',
      delta: -1,
      reason: 'generate',
      refType: 'cv',
      refId: 'cv-1',
    });
  });

  it('throws when balance is 0', async () => {
    const tx = {
      select: vi.fn().mockReturnValue({
        from: vi.fn().mockReturnValue({
          where: vi.fn().mockResolvedValue([{ delta: 1 }, { delta: -1 }]),
        }),
      }),
      insert: vi.fn(),
    } as unknown as Parameters<typeof debitCredit>[0];

    await expect(debitCredit(tx, 'user-1', 'cv-1')).rejects.toBeInstanceOf(InsufficientCreditError);
  });
});
