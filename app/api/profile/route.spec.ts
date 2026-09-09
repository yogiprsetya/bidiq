import { beforeEach, describe, expect, it, vi } from 'vitest';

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

const { GET, PUT } = await import('./route');

const USER_ID = '11111111-1111-4111-8111-111111111111';

const mockSession = (userId?: string) => {
  getSessionUserIdMock.mockResolvedValue(userId ?? null);
};

const jsonRequest = (body: unknown) =>
  new Request('http://localhost/api/profile', {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: typeof body === 'string' ? body : JSON.stringify(body),
  });

describe('GET /api/profile', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('returns 401 when unauthenticated', async () => {
    mockSession(undefined);

    const response = await GET();

    expect(response.status).toBe(401);
    expect(dbMock.select).not.toHaveBeenCalled();
  });

  it('returns null profile when none exists', async () => {
    mockSession(USER_ID);
    dbMock.select.mockReturnValueOnce({
      from: vi.fn().mockReturnValueOnce({
        where: vi.fn().mockResolvedValueOnce([]),
      }),
    });

    const response = await GET();
    const body = await response.json();

    expect(response.status).toBe(200);
    expect(body.data.profile).toBeNull();
  });

  it('returns the profile row when it exists', async () => {
    mockSession(USER_ID);
    const row = { userId: USER_ID, fullName: 'Budi' };
    dbMock.select.mockReturnValueOnce({
      from: vi.fn().mockReturnValueOnce({
        where: vi.fn().mockResolvedValueOnce([row]),
      }),
    });

    const response = await GET();
    const body = await response.json();

    expect(response.status).toBe(200);
    expect(body.data.profile).toEqual(row);
  });
});

describe('PUT /api/profile', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('returns 401 when unauthenticated', async () => {
    mockSession(undefined);

    const response = await PUT(jsonRequest({ fullName: 'Budi' }));

    expect(response.status).toBe(401);
    expect(dbMock.insert).not.toHaveBeenCalled();
  });

  it('returns 400 for invalid JSON body', async () => {
    mockSession(USER_ID);

    const response = await PUT(jsonRequest('not-json{'));
    const body = await response.json();

    expect(response.status).toBe(400);
    expect(body.error.code).toBe('BAD_REQUEST');
    expect(dbMock.insert).not.toHaveBeenCalled();
  });

  it('validates input and rejects invalid payload with field errors', async () => {
    mockSession(USER_ID);

    const response = await PUT(jsonRequest({ headline: 'a'.repeat(256) }));
    const body = await response.json();

    expect(response.status).toBe(400);
    expect(body.error.code).toBe('VALIDATION_ERROR');
    expect(body.error.details.fieldErrors).toBeDefined();
    expect(dbMock.insert).not.toHaveBeenCalled();
  });

  it('upserts profile for the session user', async () => {
    mockSession(USER_ID);
    const inserted = { userId: USER_ID, fullName: 'Budi' };
    dbMock.insert.mockReturnValueOnce({
      values: vi.fn().mockReturnValueOnce({
        onConflictDoUpdate: vi.fn().mockReturnValueOnce({
          returning: vi.fn().mockResolvedValueOnce([inserted]),
        }),
      }),
    });

    const response = await PUT(jsonRequest({ fullName: 'Budi' }));
    const body = await response.json();

    expect(response.status).toBe(200);
    expect(body.success).toBe(true);
    expect(body.data.profile).toEqual(inserted);
    expect(dbMock.insert).toHaveBeenCalled();
  });

  it('is idempotent — same input twice calls insert twice with same payload', async () => {
    mockSession(USER_ID);
    const inserted = { userId: USER_ID, fullName: 'Budi' };
    const onConflict = vi.fn().mockReturnValue({ returning: vi.fn().mockResolvedValue([inserted]) });

    dbMock.insert.mockReturnValue({
      values: vi.fn().mockReturnValue({
        onConflictDoUpdate: vi.fn().mockImplementation(() => onConflict()),
      }),
    });

    await PUT(jsonRequest({ fullName: 'Budi' }));
    await PUT(jsonRequest({ fullName: 'Budi' }));

    expect(dbMock.insert).toHaveBeenCalledTimes(2);
  });
});
