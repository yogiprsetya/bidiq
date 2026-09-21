import { PgDialect } from 'drizzle-orm/pg-core';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const dbMock = {
  select: vi.fn(),
  transaction: vi.fn(),
};

vi.mock('~/config/db', () => ({ db: dbMock }));

const { MAX_BONUS_CREDITS, findUserByEmail, grantBonus, parseBonusArgs } = await import('./grant-bonus');

const USER_ID = '11111111-1111-4111-8111-111111111111';

const USER = { id: USER_ID, email: 'user@example.com', name: 'Test User' };

const TOPUP = {
  id: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
  userId: USER_ID,
  invoiceId: 'BIDIQ-BONUS-11111111-123-abcdef12',
  amountIdr: 0,
  credits: 5,
  method: 'manual',
  source: 'bonus',
  status: 'paid',
};

const txMock = {
  insert: vi.fn(),
  select: vi.fn(),
};

/** Captures the `where` clause so a test can assert what was actually queried. */
const mockFindUser = (rows: unknown[]) => {
  const where = vi.fn().mockReturnValueOnce({ limit: vi.fn().mockResolvedValueOnce(rows) });

  dbMock.select.mockReturnValueOnce({ from: vi.fn().mockReturnValueOnce({ where }) });

  return where;
};

const mockTransaction = ({ topup, balanceRows = [] }: { topup: unknown; balanceRows?: unknown[] }) => {
  const topupValues = vi.fn().mockReturnValueOnce({
    returning: vi.fn().mockResolvedValueOnce([topup]),
  });
  const ledgerValues = vi.fn().mockResolvedValueOnce([]);

  txMock.insert.mockReturnValueOnce({ values: topupValues });
  txMock.insert.mockReturnValueOnce({ values: ledgerValues });

  txMock.select.mockReturnValueOnce({
    from: vi.fn().mockReturnValueOnce({
      where: vi.fn().mockResolvedValueOnce(balanceRows),
    }),
  });

  dbMock.transaction.mockImplementationOnce(async (callback: (tx: typeof txMock) => Promise<unknown>) =>
    callback(txMock)
  );

  return { topupValues, ledgerValues };
};

describe('parseBonusArgs', () => {
  it('parses email and credits, defaulting to a dry run', () => {
    expect(parseBonusArgs(['--email', 'user@example.com', '--credit', '5'])).toEqual({
      email: 'user@example.com',
      credits: 5,
      commit: false,
    });
  });

  it('sets commit when --commit is present', () => {
    expect(parseBonusArgs(['--email', 'user@example.com', '--credit', '5', '--commit'])).toEqual({
      email: 'user@example.com',
      credits: 5,
      commit: true,
    });
  });

  it('normalises the email so the operator need not match the stored casing', () => {
    expect(parseBonusArgs(['--email', '  USER@Example.COM  ', '--credit', '1'])).toEqual({
      email: 'user@example.com',
      credits: 1,
      commit: false,
    });
  });

  it('rejects a missing email', () => {
    expect(parseBonusArgs(['--credit', '5'])).toEqual({ error: 'Missing required --email <email>' });
  });

  it('rejects a missing credits flag', () => {
    expect(parseBonusArgs(['--email', 'user@example.com'])).toEqual({
      error: 'Missing required --credit <n>',
    });
  });

  it.each(['0', '-1', '1.5', 'abc', ''])('rejects invalid credits: %s', (credits) => {
    expect(parseBonusArgs(['--email', 'user@example.com', '--credit', credits])).toHaveProperty('error');
  });

  it('rejects credits above the sanity cap', () => {
    const over = String(MAX_BONUS_CREDITS + 1);

    expect(parseBonusArgs(['--email', 'user@example.com', '--credit', over])).toEqual({
      error: `--credit must be at most ${MAX_BONUS_CREDITS}, got ${over}`,
    });
  });

  it('rejects an unknown flag', () => {
    expect(parseBonusArgs(['--email', 'user@example.com', '--credit', '5', '--force'])).toEqual({
      error: 'Unknown argument: --force',
    });
  });

  it('rejects a flag whose value slot holds another flag', () => {
    expect(parseBonusArgs(['--email', '--credit', '5'])).toEqual({ error: 'Missing value for --email' });
  });
});

describe('findUserByEmail', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('returns the matching account', async () => {
    mockFindUser([USER]);

    await expect(findUserByEmail('user@example.com')).resolves.toEqual(USER);
  });

  it('returns null when no account matches', async () => {
    mockFindUser([]);

    await expect(findUserByEmail('nobody@example.com')).resolves.toBeNull();
  });

  it('queries with a normalised email', async () => {
    const where = mockFindUser([USER]);

    await findUserByEmail('  USER@Example.COM  ');

    const { params } = new PgDialect().sqlToQuery(where.mock.calls[0][0]);

    expect(params).toEqual(['user@example.com']);
  });
});

describe('grantBonus', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('writes the bonus topup and its ledger entry in one transaction', async () => {
    const { topupValues, ledgerValues } = mockTransaction({ topup: TOPUP, balanceRows: [{ delta: 5 }] });

    await grantBonus({ userId: USER_ID, credits: 5 });

    expect(dbMock.transaction).toHaveBeenCalledOnce();

    expect(topupValues).toHaveBeenCalledWith({
      userId: USER_ID,
      invoiceId: expect.stringMatching(/^BIDIQ-BONUS-11111111-\d+-[0-9a-f]{8}$/),
      amountIdr: 0,
      credits: 5,
      method: 'manual',
      source: 'bonus',
      status: 'paid',
      paidAt: expect.any(Date),
    });

    expect(ledgerValues).toHaveBeenCalledWith({
      userId: USER_ID,
      delta: 5,
      reason: 'bonus',
      refType: 'topup',
      refId: TOPUP.id,
    });
  });

  it('returns the topup and the balance including the grant', async () => {
    mockTransaction({ topup: TOPUP, balanceRows: [{ delta: 3 }, { delta: 5 }] });

    const result = await grantBonus({ userId: USER_ID, credits: 5 });

    expect(result.topup).toEqual(TOPUP);
    expect(result.balance).toBe(8);
  });
});
