import { beforeEach, describe, expect, it, vi } from 'vitest';

const getSessionUserIdMock = vi.fn();
const generateCvContentMock = vi.fn();
const dbMock = {
  select: vi.fn(),
  insert: vi.fn(),
  update: vi.fn(),
  transaction: vi.fn(),
};

vi.mock('~/utils/server-auth', () => ({
  getSessionUserId: (...args: unknown[]) => getSessionUserIdMock(...args),
}));

vi.mock('~/config/db', () => ({
  db: dbMock,
}));

vi.mock('~/utils/llm/generate-cv', () => ({
  generateCvContent: (...args: unknown[]) => generateCvContentMock(...args),
}));

const { POST } = await import('./route');

const USER_ID = '11111111-1111-4111-8111-111111111111';
const OTHER_USER_ID = '22222222-2222-4222-8222-222222222222';
const CV_ID = '33333333-3333-4333-8333-333333333333';

const mockSession = (userId?: string) => {
  getSessionUserIdMock.mockResolvedValue(userId ?? null);
};

const routeContext = (id: string) => ({ params: Promise.resolve({ id }) }) as never;

const postRequest = () =>
  new Request(`http://localhost/api/cv/${CV_ID}/generate`, {
    method: 'POST',
  });

const mockSelectReturning = (rows: unknown[]) => {
  dbMock.select.mockReturnValueOnce({
    from: vi.fn().mockReturnValueOnce({
      where: vi.fn().mockResolvedValueOnce(rows),
    }),
  });
};

const mockInsertResolving = () => {
  dbMock.insert.mockReturnValueOnce({
    values: vi.fn().mockResolvedValueOnce([]),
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

const mockTransactionPassthrough = () => {
  dbMock.transaction.mockImplementationOnce(async (cb: (tx: typeof dbMock) => Promise<unknown>) => cb(dbMock));
};

const cvRow = {
  id: CV_ID,
  userId: USER_ID,
  jobTitle: 'Frontend Engineer',
  company: 'Acme',
  jobRequirement: 'React, TypeScript, 3y exp',
  status: 'draft',
};

const generatedContent = {
  summary: 'Frontend engineer with 3y React experience',
  experience: [],
  skills: ['React', 'TypeScript'],
};

describe('POST /api/cv/:id/generate', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('returns 401 when unauthenticated', async () => {
    mockSession(undefined);

    const response = await POST(postRequest(), routeContext(CV_ID));

    expect(response.status).toBe(401);
    expect(dbMock.select).not.toHaveBeenCalled();
    expect(dbMock.transaction).not.toHaveBeenCalled();
  });

  it('returns 400 for empty id', async () => {
    mockSession(USER_ID);

    const response = await POST(postRequest(), routeContext('   '));

    expect(response.status).toBe(400);
    expect(dbMock.select).not.toHaveBeenCalled();
  });

  it('returns 404 when cv does not exist', async () => {
    mockSession(USER_ID);
    mockSelectReturning([]);

    const response = await POST(postRequest(), routeContext(CV_ID));

    expect(response.status).toBe(404);
    expect(dbMock.transaction).not.toHaveBeenCalled();
  });

  it('returns 404 when cv belongs to another user', async () => {
    mockSession(USER_ID);
    mockSelectReturning([{ ...cvRow, userId: OTHER_USER_ID }]);

    const response = await POST(postRequest(), routeContext(CV_ID));

    expect(response.status).toBe(404);
    expect(dbMock.transaction).not.toHaveBeenCalled();
  });

  it('returns 402 when credit balance below 1', async () => {
    mockSession(USER_ID);
    mockSelectReturning([cvRow]);
    mockTransactionPassthrough();
    mockSelectReturning([]);

    const response = await POST(postRequest(), routeContext(CV_ID));
    const body = await response.json();

    expect(response.status).toBe(402);
    expect(body.success).toBe(false);
    expect(generateCvContentMock).not.toHaveBeenCalled();
    expect(dbMock.insert).not.toHaveBeenCalled();
    expect(dbMock.update).not.toHaveBeenCalled();
  });

  it('debits 1 credit, calls LLM, saves generated content with status generated', async () => {
    mockSession(USER_ID);
    mockSelectReturning([cvRow]);
    mockTransactionPassthrough();
    mockSelectReturning([{ delta: 6 }, { delta: -1 }]);
    mockInsertResolving();
    mockSelectReturning([{ userId: USER_ID, fullName: 'Budi' }]);
    generateCvContentMock.mockResolvedValueOnce(generatedContent);
    const updated = { ...cvRow, generatedContent, status: 'generated' };
    mockUpdateReturning([updated]);

    const response = await POST(postRequest(), routeContext(CV_ID));
    const body = await response.json();

    expect(response.status).toBe(200);
    expect(body.success).toBe(true);
    expect(body.data.cv).toEqual(updated);
    expect(generateCvContentMock).toHaveBeenCalledOnce();
    expect(dbMock.insert).toHaveBeenCalledOnce();
    expect(dbMock.update).toHaveBeenCalledOnce();
  });

  it('returns 500 and skips update when LLM fails', async () => {
    mockSession(USER_ID);
    mockSelectReturning([cvRow]);
    mockTransactionPassthrough();
    mockSelectReturning([{ delta: 5 }]);
    mockInsertResolving();
    mockSelectReturning([{ userId: USER_ID }]);
    generateCvContentMock.mockRejectedValueOnce(new Error('LLM boom'));

    const response = await POST(postRequest(), routeContext(CV_ID));
    const body = await response.json();

    expect(response.status).toBe(500);
    expect(body.success).toBe(false);
    expect(dbMock.update).not.toHaveBeenCalled();
  });

  it('charges again on regen', async () => {
    mockSession(USER_ID);

    for (let i = 0; i < 2; i++) {
      mockSelectReturning([cvRow]);
      mockTransactionPassthrough();
      mockSelectReturning([{ delta: 6 - i }]);
      mockInsertResolving();
      mockSelectReturning([{ userId: USER_ID }]);
      generateCvContentMock.mockResolvedValueOnce(generatedContent);
      mockUpdateReturning([{ ...cvRow, generatedContent, status: 'generated' }]);

      const response = await POST(postRequest(), routeContext(CV_ID));

      expect(response.status).toBe(200);
    }

    expect(dbMock.insert).toHaveBeenCalledTimes(2);
    expect(generateCvContentMock).toHaveBeenCalledTimes(2);
  });
});
