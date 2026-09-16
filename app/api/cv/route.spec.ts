import { beforeEach, describe, expect, it, vi } from 'vitest';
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
  const limit = vi.fn().mockResolvedValueOnce(rows);

  dbMock.select.mockReturnValueOnce({
    from: vi.fn().mockReturnValueOnce({
      where: vi.fn().mockReturnValueOnce({
        orderBy: vi.fn().mockReturnValueOnce({ limit }),
      }),
    }),
  });

  return { limit };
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
    const { limit } = mockSelectReturning([]);

    const response = await GET(getRequest());

    expect(response.status).toBe(200);
    expect(limit).toHaveBeenCalledWith(DEFAULT_LIMIT);
  });

  it('applies limit filter when provided', async () => {
    mockSession(USER_ID);

    const rows = [{ id: '33333333-3333-4333-8333-333333333333', userId: USER_ID, jobTitle: 'Frontend Engineer' }];
    const { limit } = mockSelectReturning(rows);

    const response = await GET(getRequest('http://localhost/api/cv?limit=3'));
    const body = await response.json();

    expect(response.status).toBe(200);
    expect(body.data.cvs).toEqual(rows);
    expect(limit).toHaveBeenCalledWith(3);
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
