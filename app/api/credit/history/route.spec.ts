import { beforeEach, describe, expect, it, vi } from 'vitest';
import { PgDialect } from 'drizzle-orm/pg-core';
import { DEFAULT_LIMIT, MAX_LIMIT } from '~/schema/pagination';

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
  const offset = vi.fn().mockResolvedValueOnce(rows);
  const limit = vi.fn().mockReturnValueOnce({ offset });
  const orderBy = vi.fn().mockReturnValueOnce({ limit });

  dbMock.select.mockReturnValueOnce({
    from: vi.fn().mockReturnValueOnce({
      where: vi.fn().mockReturnValueOnce({ orderBy }),
    }),
  });

  return { limit, offset, orderBy };
};

const getRequest = (url = 'http://localhost/api/credit/history') => new Request(url);

describe('GET /api/credit/history', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('returns 401 when unauthenticated', async () => {
    mockSession(undefined);

    const response = await GET(getRequest());

    expect(response.status).toBe(401);
    expect(dbMock.select).not.toHaveBeenCalled();
  });

  it('returns empty history when ledger is empty', async () => {
    mockSession(USER_ID);
    mockSelectReturning([]);

    const response = await GET(getRequest());
    const body = await response.json();

    expect(response.status).toBe(200);
    expect(body.data.history).toEqual([]);
    expect(body.meta.pagination).toEqual({ page: 1, limit: DEFAULT_LIMIT, hasNext: false });
  });

  it('returns ledger rows desc', async () => {
    mockSession(USER_ID);
    const rows = [
      { id: 'b', userId: USER_ID, delta: -1, reason: 'generate' },
      { id: 'a', userId: USER_ID, delta: 6, reason: 'topup' },
    ];
    mockSelectReturning(rows);

    const response = await GET(getRequest());
    const body = await response.json();

    expect(response.status).toBe(200);
    expect(body.data.history).toEqual(rows);
  });

  it('applies the default limit when no params are given', async () => {
    mockSession(USER_ID);
    const { limit, offset } = mockSelectReturning([]);

    const response = await GET(getRequest());
    const body = await response.json();

    expect(response.status).toBe(200);
    expect(limit).toHaveBeenCalledWith(DEFAULT_LIMIT + 1);
    expect(offset).toHaveBeenCalledWith(0);
    expect(body.meta.pagination).toEqual({ page: 1, limit: DEFAULT_LIMIT, hasNext: false });
  });

  it('applies the offset for page 2', async () => {
    mockSession(USER_ID);
    const { limit, offset } = mockSelectReturning([]);

    const response = await GET(getRequest('http://localhost/api/credit/history?page=2&limit=5'));
    const body = await response.json();

    expect(response.status).toBe(200);
    expect(limit).toHaveBeenCalledWith(6);
    expect(offset).toHaveBeenCalledWith(5);
    expect(body.meta.pagination).toEqual({ page: 2, limit: 5, hasNext: false });
  });

  it('drops the limit+1 probe row and reports hasNext', async () => {
    mockSession(USER_ID);

    const rows = [
      { id: '4', userId: USER_ID, delta: 1, reason: 'topup' },
      { id: '3', userId: USER_ID, delta: -1, reason: 'generate' },
      { id: '2', userId: USER_ID, delta: -1, reason: 'generate' },
      { id: '1', userId: USER_ID, delta: 5, reason: 'topup' },
    ];
    mockSelectReturning(rows);

    const response = await GET(getRequest('http://localhost/api/credit/history?limit=3'));
    const body = await response.json();

    expect(response.status).toBe(200);
    expect(body.data.history).toEqual(rows.slice(0, 3));
    expect(body.meta.pagination).toEqual({ page: 1, limit: 3, hasNext: true });
  });

  it('orders by createdAt desc then id desc', async () => {
    mockSession(USER_ID);
    const { orderBy } = mockSelectReturning([]);

    await GET(getRequest());

    expect(orderBy).toHaveBeenCalledTimes(1);

    // Tiebreaking on `id` keeps offset pagination stable when two rows share a
    // `created_at` timestamp.
    const dialect = new PgDialect();
    const rendered = orderBy.mock.calls[0].map((clause) => dialect.sqlToQuery(clause).sql);

    expect(rendered).toEqual(['"credit_ledger"."created_at" desc', '"credit_ledger"."id" desc']);
  });

  it('returns an empty page with hasNext false when page is out of range', async () => {
    mockSession(USER_ID);
    mockSelectReturning([]);

    const response = await GET(getRequest('http://localhost/api/credit/history?page=99&limit=10'));
    const body = await response.json();

    expect(response.status).toBe(200);
    expect(body.data.history).toEqual([]);
    expect(body.meta.pagination).toEqual({ page: 99, limit: 10, hasNext: false });
  });

  it('returns 400 when limit is invalid', async () => {
    mockSession(USER_ID);

    const response = await GET(getRequest('http://localhost/api/credit/history?limit=abc'));
    const body = await response.json();

    expect(response.status).toBe(400);
    expect(body.error.code).toBe('VALIDATION_ERROR');
    expect(dbMock.select).not.toHaveBeenCalled();
  });

  it('returns 400 when limit exceeds the maximum', async () => {
    mockSession(USER_ID);

    const response = await GET(getRequest(`http://localhost/api/credit/history?limit=${MAX_LIMIT + 1}`));
    const body = await response.json();

    expect(response.status).toBe(400);
    expect(body.error.code).toBe('VALIDATION_ERROR');
    expect(dbMock.select).not.toHaveBeenCalled();
  });

  it('returns 400 when page is invalid', async () => {
    mockSession(USER_ID);

    const response = await GET(getRequest('http://localhost/api/credit/history?page=0'));
    const body = await response.json();

    expect(response.status).toBe(400);
    expect(body.error.code).toBe('VALIDATION_ERROR');
    expect(dbMock.select).not.toHaveBeenCalled();
  });

  it('keeps meta.timestamp alongside pagination', async () => {
    mockSession(USER_ID);
    mockSelectReturning([]);

    const response = await GET(getRequest());
    const body = await response.json();

    expect(body.meta.timestamp).toEqual(expect.any(String));
  });
});
