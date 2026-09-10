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
const OTHER_USER_ID = '22222222-2222-4222-8222-222222222222';
const CV_ID = '33333333-3333-4333-8333-333333333333';

const mockSession = (userId?: string) => {
  getSessionUserIdMock.mockResolvedValue(userId ?? null);
};

const routeContext = (id: string) => ({ params: Promise.resolve({ id }) }) as never;

const mockSelectReturning = (rows: unknown[]) => {
  dbMock.select.mockReturnValueOnce({
    from: vi.fn().mockReturnValueOnce({
      where: vi.fn().mockResolvedValueOnce(rows),
    }),
  });
};

const generatedContent = {
  summary: 'Frontend engineer with 3y React experience',
  experience: [
    {
      company: 'Acme',
      title: 'Frontend Engineer',
      start: '2022-01',
      bullets: ['Built X'],
    },
  ],
  skills: ['React', 'TypeScript'],
};

const cvRow = {
  id: CV_ID,
  userId: USER_ID,
  jobTitle: 'Frontend Engineer',
  company: 'Acme',
  jobLink: null,
  jobRequirement: 'React, TypeScript, 3y exp',
  generatedContent,
  status: 'generated',
};

describe('GET /api/cv/:id/pdf', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('returns 401 when unauthenticated', async () => {
    mockSession(undefined);

    const response = await GET(new Request(`http://localhost/api/cv/${CV_ID}/pdf`), routeContext(CV_ID));

    expect(response.status).toBe(401);
    expect(dbMock.select).not.toHaveBeenCalled();
  });

  it('returns 400 for empty id', async () => {
    mockSession(USER_ID);

    const response = await GET(new Request('http://localhost/api/cv/%20%20%20/pdf'), routeContext('   '));

    expect(response.status).toBe(400);
    expect(dbMock.select).not.toHaveBeenCalled();
  });

  it('returns 404 when cv does not exist', async () => {
    mockSession(USER_ID);
    mockSelectReturning([]);

    const response = await GET(new Request(`http://localhost/api/cv/${CV_ID}/pdf`), routeContext(CV_ID));

    expect(response.status).toBe(404);
  });

  it('returns 404 when cv belongs to another user', async () => {
    mockSession(USER_ID);
    mockSelectReturning([{ ...cvRow, userId: OTHER_USER_ID }]);

    const response = await GET(new Request(`http://localhost/api/cv/${CV_ID}/pdf`), routeContext(CV_ID));

    expect(response.status).toBe(404);
  });

  it('returns 404 when cv has no generated content yet', async () => {
    mockSession(USER_ID);
    mockSelectReturning([{ ...cvRow, generatedContent: null, status: 'draft' }]);

    const response = await GET(new Request(`http://localhost/api/cv/${CV_ID}/pdf`), routeContext(CV_ID));

    expect(response.status).toBe(404);
  });

  it('returns 200 with application/pdf for owner without debiting credit', async () => {
    mockSession(USER_ID);
    mockSelectReturning([cvRow]);

    const response = await GET(new Request(`http://localhost/api/cv/${CV_ID}/pdf`), routeContext(CV_ID));

    expect(response.status).toBe(200);
    expect(response.headers.get('content-type')).toContain('application/pdf');
    expect(response.headers.get('content-disposition')).toContain(CV_ID);

    const text = await response.text();

    expect(text.startsWith('%PDF')).toBe(true);
    expect(text).toContain('Frontend Engineer');
  });
});
