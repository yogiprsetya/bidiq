import { beforeEach, describe, expect, it, vi } from 'vitest';
import { PgDialect } from 'drizzle-orm/pg-core';
import { DEFAULT_LIMIT, MAX_LIMIT } from '~/schema/pagination';

const getSessionUserIdMock = vi.fn();
const dbMock = {
  select: vi.fn(),
  insert: vi.fn(),
};

vi.mock('~/utils/server-auth', () => ({
  getSessionUserId: (...args: unknown[]) => getSessionUserIdMock(...args),
}));

vi.mock('~/config/db', () => ({
  db: dbMock,
}));

const { GET, POST } = await import('./route');

const USER_ID = '11111111-1111-4111-8111-111111111111';

const mockSession = (userId?: string) => {
  getSessionUserIdMock.mockResolvedValue(userId ?? null);
};

const jsonRequest = (body: unknown) =>
  new Request('http://localhost/api/cv', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: typeof body === 'string' ? body : JSON.stringify(body),
  });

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

const getRequest = (url = 'http://localhost/api/cv') => new Request(url);

const validPayload = {
  jobTitle: 'Frontend Engineer',
  company: 'Acme',
  jobRequirement: 'React, TypeScript, 3y exp',
};

describe('GET /api/cv', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('returns 401 when unauthenticated', async () => {
    mockSession(undefined);

    const response = await GET(getRequest());

    expect(response.status).toBe(401);
    expect(dbMock.select).not.toHaveBeenCalled();
  });

  it('returns empty list when user has no cvs', async () => {
    mockSession(USER_ID);
    mockSelectReturning([]);

    const response = await GET(getRequest());
    const body = await response.json();

    expect(response.status).toBe(200);
    expect(body.success).toBe(true);
    expect(body.data.cvs).toEqual([]);
    expect(body.meta.pagination).toEqual({ page: 1, limit: DEFAULT_LIMIT, hasNext: false });
  });

  it('returns only user cvs', async () => {
    mockSession(USER_ID);

    const rows = [
      { id: '33333333-3333-4333-8333-333333333333', userId: USER_ID, jobTitle: 'Frontend Engineer' },
      { id: '44444444-4444-4444-8444-444444444444', userId: USER_ID, jobTitle: 'Backend Engineer' },
    ];
    mockSelectReturning(rows);

    const response = await GET(getRequest());
    const body = await response.json();

    expect(response.status).toBe(200);
    expect(body.data.cvs).toEqual(rows);
    expect(dbMock.select).toHaveBeenCalled();
  });

  it('returns 400 when limit is invalid', async () => {
    mockSession(USER_ID);

    const response = await GET(getRequest('http://localhost/api/cv?limit=abc'));
    const body = await response.json();

    expect(response.status).toBe(400);
    expect(body.error.code).toBe('VALIDATION_ERROR');
    expect(dbMock.select).not.toHaveBeenCalled();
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

  it('applies limit filter when provided', async () => {
    mockSession(USER_ID);

    const rows = [{ id: '33333333-3333-4333-8333-333333333333', userId: USER_ID, jobTitle: 'Frontend Engineer' }];
    const { limit, offset } = mockSelectReturning(rows);

    const response = await GET(getRequest('http://localhost/api/cv?limit=3'));
    const body = await response.json();

    expect(response.status).toBe(200);
    expect(body.data.cvs).toEqual(rows);
    expect(limit).toHaveBeenCalledWith(4);
    expect(offset).toHaveBeenCalledWith(0);
    expect(body.meta.pagination).toEqual({ page: 1, limit: 3, hasNext: false });
  });

  it('drops the limit+1 probe row and reports hasNext', async () => {
    mockSession(USER_ID);

    const rows = [
      { id: '1', userId: USER_ID, jobTitle: 'A' },
      { id: '2', userId: USER_ID, jobTitle: 'B' },
      { id: '3', userId: USER_ID, jobTitle: 'C' },
      { id: '4', userId: USER_ID, jobTitle: 'D' },
    ];
    mockSelectReturning(rows);

    const response = await GET(getRequest('http://localhost/api/cv?limit=3'));
    const body = await response.json();

    expect(response.status).toBe(200);
    expect(body.data.cvs).toEqual(rows.slice(0, 3));
    expect(body.meta.pagination).toEqual({ page: 1, limit: 3, hasNext: true });
  });

  it('applies the offset for page 2', async () => {
    mockSession(USER_ID);
    const { limit, offset } = mockSelectReturning([]);

    const response = await GET(getRequest('http://localhost/api/cv?page=2&limit=10'));
    const body = await response.json();

    expect(response.status).toBe(200);
    expect(limit).toHaveBeenCalledWith(11);
    expect(offset).toHaveBeenCalledWith(10);
    expect(body.meta.pagination).toEqual({ page: 2, limit: 10, hasNext: false });
  });

  it('computes offset for later pages', async () => {
    mockSession(USER_ID);
    const { offset } = mockSelectReturning([]);

    await GET(getRequest('http://localhost/api/cv?page=4&limit=5'));

    expect(offset).toHaveBeenCalledWith(15);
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

    expect(rendered).toEqual(['"cvs"."created_at" desc', '"cvs"."id" desc']);
  });

  it('returns an empty page with hasNext false when page is out of range', async () => {
    mockSession(USER_ID);
    mockSelectReturning([]);

    const response = await GET(getRequest('http://localhost/api/cv?page=99&limit=10'));
    const body = await response.json();

    expect(response.status).toBe(200);
    expect(body.data.cvs).toEqual([]);
    expect(body.meta.pagination).toEqual({ page: 99, limit: 10, hasNext: false });
  });

  it('returns 400 when page is invalid', async () => {
    mockSession(USER_ID);

    const response = await GET(getRequest('http://localhost/api/cv?page=0'));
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

  it('returns 400 when limit exceeds the maximum', async () => {
    mockSession(USER_ID);

    const response = await GET(getRequest(`http://localhost/api/cv?limit=${MAX_LIMIT + 1}`));
    const body = await response.json();

    expect(response.status).toBe(400);
    expect(body.error.code).toBe('VALIDATION_ERROR');
    expect(dbMock.select).not.toHaveBeenCalled();
  });
});

describe('POST /api/cv', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('returns 401 when unauthenticated', async () => {
    mockSession(undefined);

    const response = await POST(jsonRequest(validPayload));

    expect(response.status).toBe(401);
    expect(dbMock.insert).not.toHaveBeenCalled();
  });

  it('returns 400 for invalid JSON body', async () => {
    mockSession(USER_ID);

    const response = await POST(jsonRequest('not-json{'));
    const body = await response.json();

    expect(response.status).toBe(400);
    expect(body.error.code).toBe('BAD_REQUEST');
    expect(dbMock.insert).not.toHaveBeenCalled();
  });

  it('rejects empty payload with field errors', async () => {
    mockSession(USER_ID);

    const response = await POST(jsonRequest({}));
    const body = await response.json();

    expect(response.status).toBe(400);
    expect(body.error.code).toBe('VALIDATION_ERROR');
    expect(body.error.details.fieldErrors).toBeDefined();
    expect(dbMock.insert).not.toHaveBeenCalled();
  });

  it('rejects missing jobTitle', async () => {
    mockSession(USER_ID);

    const response = await POST(jsonRequest({ company: 'Acme', jobRequirement: 'React' }));
    const body = await response.json();

    expect(response.status).toBe(400);
    expect(body.error.code).toBe('VALIDATION_ERROR');
    expect(dbMock.insert).not.toHaveBeenCalled();
  });

  it('creates cv and returns 201 for valid payload', async () => {
    mockSession(USER_ID);

    const inserted = { id: '33333333-3333-4333-8333-333333333333', userId: USER_ID, ...validPayload };

    dbMock.insert.mockReturnValueOnce({
      values: vi.fn().mockReturnValueOnce({
        returning: vi.fn().mockResolvedValueOnce([inserted]),
      }),
    });

    const response = await POST(jsonRequest(validPayload));
    const body = await response.json();

    expect(response.status).toBe(201);
    expect(body.success).toBe(true);
    expect(body.data.cv).toEqual(inserted);
    expect(dbMock.insert).toHaveBeenCalled();
  });

  it('accepts optional jobLink', async () => {
    mockSession(USER_ID);

    const payload = { ...validPayload, jobLink: 'https://example.com/jobs/1' };
    const inserted = { id: '33333333-3333-4333-8333-333333333333', userId: USER_ID, ...payload };

    dbMock.insert.mockReturnValueOnce({
      values: vi.fn().mockReturnValueOnce({
        returning: vi.fn().mockResolvedValueOnce([inserted]),
      }),
    });

    const response = await POST(jsonRequest(payload));
    const body = await response.json();

    expect(response.status).toBe(201);
    expect(body.data.cv).toEqual(inserted);
  });
});
