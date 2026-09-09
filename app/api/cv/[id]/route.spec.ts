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

const { PATCH } = await import('./route');

const mockSession = (userId?: number) => {
  getSessionUserIdMock.mockResolvedValue(userId ?? null);
};

const patchRequest = (body: unknown) =>
  new Request('http://localhost/api/cv/1', {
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

  it('returns 400 for non-numeric id', async () => {
    mockSession(1);

    const response = await PATCH(patchRequest({ status: 'applied' }), {
      params: Promise.resolve({ id: 'abc' }),
    } as never);

    expect(response.status).toBe(400);
    expect(dbMock.update).not.toHaveBeenCalled();
  });

  it('returns 400 for invalid JSON body', async () => {
    mockSession(1);

    const response = await PATCH(patchRequest('not-json{'), {
      params: Promise.resolve({ id: '1' }),
    } as never);

    expect(response.status).toBe(400);
    expect(dbMock.update).not.toHaveBeenCalled();
  });

  it('returns 400 for invalid status enum', async () => {
    mockSession(1);

    const response = await PATCH(patchRequest({ status: 'foo' }), {
      params: Promise.resolve({ id: '1' }),
    } as never);

    const body = await response.json();

    expect(response.status).toBe(400);
    expect(body.error.code).toBe('VALIDATION_ERROR');
    expect(dbMock.update).not.toHaveBeenCalled();
  });

  it('returns 404 when cv does not exist', async () => {
    mockSession(1);
    mockSelectReturning([]);

    const response = await PATCH(patchRequest({ status: 'applied' }), {
      params: Promise.resolve({ id: '1' }),
    } as never);

    expect(response.status).toBe(404);
    expect(dbMock.update).not.toHaveBeenCalled();
  });

  it('returns 404 when cv belongs to another user', async () => {
    mockSession(1);
    mockSelectReturning([{ id: 1, userId: 2, status: 'draft' }]);

    const response = await PATCH(patchRequest({ status: 'applied' }), {
      params: Promise.resolve({ id: '1' }),
    } as never);

    expect(response.status).toBe(404);
    expect(dbMock.update).not.toHaveBeenCalled();
  });

  it('updates status and returns 200 with updated cv for owner', async () => {
    mockSession(1);
    mockSelectReturning([{ id: 1, userId: 1, status: 'draft' }]);

    const updated = { id: 1, userId: 1, status: 'applied' };
    mockUpdateReturning([updated]);

    const response = await PATCH(patchRequest({ status: 'applied' }), {
      params: Promise.resolve({ id: '1' }),
    } as never);

    const body = await response.json();

    expect(response.status).toBe(200);
    expect(body.success).toBe(true);
    expect(body.data.cv).toEqual(updated);
    expect(dbMock.update).toHaveBeenCalled();
  });
});
