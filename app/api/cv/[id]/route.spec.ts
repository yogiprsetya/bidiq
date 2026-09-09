import { beforeEach, describe, expect, it, vi } from 'vitest';

const getSessionUserIdMock = vi.fn();
const dbMock = {
  select: vi.fn(),
  update: vi.fn(),
};

vi.mock('~/utils/server-auth', () => ({
  getSessionUserId: (...args: unknown[]) => getSessionUserIdMock(...args),
}));

vi.mock('~/config/db', () => ({
  db: dbMock,
}));

const { GET, PATCH } = await import('./route');

const USER_ID = '11111111-1111-4111-8111-111111111111';
const OTHER_USER_ID = '22222222-2222-4222-8222-222222222222';
const CV_ID = '33333333-3333-4333-8333-333333333333';

const mockSession = (userId?: string) => {
  getSessionUserIdMock.mockResolvedValue(userId ?? null);
};

const routeContext = (id: string) => ({ params: Promise.resolve({ id }) }) as never;

const patchRequest = (body: unknown) =>
  new Request(`http://localhost/api/cv/${CV_ID}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: typeof body === 'string' ? body : JSON.stringify(body),
  });

const mockSelectReturning = (rows: unknown[]) => {
  dbMock.select.mockReturnValueOnce({
    from: vi.fn().mockReturnValueOnce({
      where: vi.fn().mockResolvedValueOnce(rows),
    }),
  });
};

const mockUpdateReturning = (rows: unknown[]) => {
  dbMock.update.mockReturnValueOnce({
    set: vi.fn().mockReturnValueOnce({
      where: vi.fn().mockReturnValueOnce({
        returning: vi.fn().mockResolvedValueOnce(rows),
      }),
    }),
  });
};

describe('GET /api/cv/:id', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('returns 401 when unauthenticated', async () => {
    mockSession(undefined);

    const response = await GET(new Request(`http://localhost/api/cv/${CV_ID}`), routeContext(CV_ID));

    expect(response.status).toBe(401);
    expect(dbMock.select).not.toHaveBeenCalled();
  });

  it('returns 400 for empty id', async () => {
    mockSession(USER_ID);

    const response = await GET(new Request('http://localhost/api/cv/%20%20%20'), routeContext('   '));

    expect(response.status).toBe(400);
    expect(dbMock.select).not.toHaveBeenCalled();
  });

  it('returns 404 when cv does not exist', async () => {
    mockSession(USER_ID);
    mockSelectReturning([]);

    const response = await GET(new Request(`http://localhost/api/cv/${CV_ID}`), routeContext(CV_ID));

    expect(response.status).toBe(404);
  });

  it('returns 404 when cv belongs to another user', async () => {
    mockSession(USER_ID);
    mockSelectReturning([{ id: CV_ID, userId: OTHER_USER_ID, jobTitle: 'Frontend Engineer' }]);

    const response = await GET(new Request(`http://localhost/api/cv/${CV_ID}`), routeContext(CV_ID));

    expect(response.status).toBe(404);
  });

  it('returns 200 with cv for owner', async () => {
    mockSession(USER_ID);

    const row = { id: CV_ID, userId: USER_ID, jobTitle: 'Frontend Engineer' };
    mockSelectReturning([row]);

    const response = await GET(new Request(`http://localhost/api/cv/${CV_ID}`), routeContext(CV_ID));
    const body = await response.json();

    expect(response.status).toBe(200);
    expect(body.success).toBe(true);
    expect(body.data.cv).toEqual(row);
  });
});

describe('PATCH /api/cv/:id', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('returns 401 when unauthenticated', async () => {
    mockSession(undefined);

    const response = await PATCH(patchRequest({ status: 'applied' }), {
      params: Promise.resolve({ id: '1' }),
    } as never);

    expect(response.status).toBe(401);
    expect(dbMock.update).not.toHaveBeenCalled();
  });

  it('returns 400 for empty id', async () => {
    mockSession(USER_ID);

    const response = await PATCH(patchRequest({ status: 'applied' }), {
      params: Promise.resolve({ id: '   ' }),
    } as never);

    expect(response.status).toBe(400);
    expect(dbMock.update).not.toHaveBeenCalled();
  });

  it('returns 400 for invalid JSON body', async () => {
    mockSession(USER_ID);

    const response = await PATCH(patchRequest('not-json{'), {
      params: Promise.resolve({ id: CV_ID }),
    } as never);

    expect(response.status).toBe(400);
    expect(dbMock.update).not.toHaveBeenCalled();
  });

  it('returns 400 for invalid status enum', async () => {
    mockSession(USER_ID);

    const response = await PATCH(patchRequest({ status: 'foo' }), {
      params: Promise.resolve({ id: CV_ID }),
    } as never);

    const body = await response.json();

    expect(response.status).toBe(400);
    expect(body.error.code).toBe('VALIDATION_ERROR');
    expect(dbMock.update).not.toHaveBeenCalled();
  });

  it('returns 404 when cv does not exist', async () => {
    mockSession(USER_ID);
    mockSelectReturning([]);

    const response = await PATCH(patchRequest({ status: 'applied' }), {
      params: Promise.resolve({ id: CV_ID }),
    } as never);

    expect(response.status).toBe(404);
    expect(dbMock.update).not.toHaveBeenCalled();
  });

  it('returns 404 when cv belongs to another user', async () => {
    mockSession(USER_ID);
    mockSelectReturning([{ id: CV_ID, userId: OTHER_USER_ID, status: 'draft' }]);

    const response = await PATCH(patchRequest({ status: 'applied' }), {
      params: Promise.resolve({ id: CV_ID }),
    } as never);

    expect(response.status).toBe(404);
    expect(dbMock.update).not.toHaveBeenCalled();
  });

  it('updates status and returns 200 with updated cv for owner', async () => {
    mockSession(USER_ID);
    mockSelectReturning([{ id: CV_ID, userId: USER_ID, status: 'draft' }]);

    const updated = { id: CV_ID, userId: USER_ID, status: 'applied' };
    mockUpdateReturning([updated]);

    const response = await PATCH(patchRequest({ status: 'applied' }), {
      params: Promise.resolve({ id: CV_ID }),
    } as never);

    const body = await response.json();

    expect(response.status).toBe(200);
    expect(body.success).toBe(true);
    expect(body.data.cv).toEqual(updated);
    expect(dbMock.update).toHaveBeenCalled();
  });
});
