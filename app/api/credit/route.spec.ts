import { beforeEach, describe, expect, it, vi } from 'vitest';

const getSessionUserIdMock = vi.fn();

const dbMock = {
  select: vi.fn(),
};

vi.mock('~/utils/server-auth', () => ({
  getSessionUserId: (...args: unknown[]) => getSessionUserIdMock(...args),
}));

vi.mock('~/config/db', () => ({
  db: dbMock,
}));

const { GET } = await import('./route');

const USER_ID = '11111111-1111-4111-8111-111111111111';

const mockSession = (userId?: string) => {
  getSessionUserIdMock.mockResolvedValue(userId ?? null);
};

const mockSelectReturning = (rows: unknown[]) => {
  dbMock.select.mockReturnValueOnce({
    from: vi.fn().mockReturnValueOnce({
      where: vi.fn().mockReturnValueOnce({
        orderBy: vi.fn().mockResolvedValueOnce(rows),
      }),
    }),
  });
};

describe('GET /api/credit', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('returns 401 when unauthenticated', async () => {
    mockSession(undefined);

    const response = await GET();

    expect(response.status).toBe(401);
    expect(dbMock.select).not.toHaveBeenCalled();
  });

  it('returns zero balance with empty history', async () => {
    mockSession(USER_ID);
    mockSelectReturning([]);

    const response = await GET();
    const body = await response.json();

    expect(response.status).toBe(200);
    expect(body.data.credit.balance).toBe(0);
    expect(body.data.credit.history).toEqual([]);
  });

  it('sums ledger deltas as balance and returns history desc', async () => {
    mockSession(USER_ID);
    const rows = [
      { id: 'b', userId: USER_ID, delta: -1, reason: 'generate' },
      { id: 'a', userId: USER_ID, delta: 6, reason: 'topup' },
    ];
    mockSelectReturning(rows);

    const response = await GET();
    const body = await response.json();

    expect(response.status).toBe(200);
    expect(body.data.credit.balance).toBe(5);
    expect(body.data.credit.history).toEqual(rows);
  });
});
