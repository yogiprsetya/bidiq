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

const { GET, buildCvPdf } = await import('./route');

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
      location: 'Jakarta',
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

describe('buildCvPdf', () => {
  const longSummary =
    'Frontend engineer with 3y React experience building scalable design systems, ' +
    'accessible components, and performance-tuned dashboards for high-traffic products.';

  const longBullet =
    'Led migration of a legacy jQuery codebase to React 19 with TypeScript, ' +
    'reducing bundle size by 42% and improving Lighthouse scores across the board.';

  const content = {
    summary: longSummary,
    experience: [
      {
        company: 'Acme',
        title: 'Frontend Engineer',
        location: 'Jakarta',
        start: '2022-01',
        end: 'Present',
        bullets: [longBullet, 'Built X'],
      },
    ],
    skills: ['React', 'TypeScript', 'Next.js', 'Tailwind CSS', 'Vitest', 'Node.js'],
  };

  const decodeStream = (pdf: Uint8Array): string => {
    const raw = new TextDecoder('latin1').decode(pdf);
    const match = raw.match(/stream\n([\s\S]*?)\nendstream/);

    return match ? match[1] : '';
  };

  it('renders summary, experience, and skills sections', () => {
    const pdf = buildCvPdf({ jobTitle: 'Frontend Engineer', company: 'Acme', content });
    const stream = decodeStream(pdf);

    expect(stream).toContain('SUMMARY');
    expect(stream).toContain('EXPERIENCE');
    expect(stream).toContain('SKILLS');
    expect(stream).toContain('Frontend Engineer');
    expect(stream).toContain('Acme');
    expect(stream).toContain('2022-01 \\226 Present');
  });

  it('draws a bullet circle for each experience bullet', () => {
    const pdf = buildCvPdf({ jobTitle: 'Frontend Engineer', company: 'Acme', content });
    const stream = decodeStream(pdf);

    const bulletOps = stream.split('\n').filter((line) => line.includes(' c ') && line.includes('f 0 G'));

    expect(bulletOps.length).toBe(2);
  });

  it('wraps long text within the right margin', () => {
    const pdf = buildCvPdf({ jobTitle: 'Frontend Engineer', company: 'Acme', content });
    const stream = decodeStream(pdf);

    const textOps = stream.match(/\((.*?)\) Tj/g) ?? [];
    const wideLines = textOps.filter((op) => op.length > 115);

    expect(wideLines.length).toBe(0);
  });

  it('renders profile name, headline, contact, and education when provided', () => {
    const pdf = buildCvPdf({
      jobTitle: 'Frontend Engineer',
      company: 'Acme',
      content,
      profile: {
        fullName: 'Budi Santoso',
        headline: 'Frontend Engineer',
        contact: {
          email: 'budi@example.com',
          phone: '+62 812-3456-7890',
          location: 'Jakarta',
          links: [{ link: 'https://github.com/budi', label: 'GitHub' }],
        },
        education: [{ school: 'Universitas Indonesia', degree: 'BSc Computer Science', start: '2015' }],
      },
    });

    const stream = decodeStream(pdf);

    expect(stream).toContain('Budi Santoso');
    expect(stream).toContain('budi@example.com \\267 +62 812-3456-7890 \\267 Jakarta \\267 GitHub');
    expect(stream).toContain('EDUCATION');
    expect(stream).toContain('BSc Computer Science');
    expect(stream).toContain('Universitas Indonesia');
  });

  it('falls back to Curriculum Vitae when profile name is empty', () => {
    const pdf = buildCvPdf({ jobTitle: 'Frontend Engineer', company: 'Acme', content });

    const stream = decodeStream(pdf);

    expect(stream).toContain('Curriculum Vitae');
  });
});
