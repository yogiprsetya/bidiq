import { beforeEach, describe, expect, it, vi } from 'vitest';

const fetchMock = vi.fn();

vi.stubGlobal('fetch', fetchMock);

const { generateCvContent } = await import('./generate-cv');

const PROFILE = {
  userId: '11111111-1111-4111-8111-111111111111',
  fullName: 'Yogi Prasetya',
  headline: 'Frontend Engineer',
  summary: '7 years frontend experience',
  experience: [
    {
      company: 'Telkom',
      title: 'Senior Frontend Engineer',
      location: 'Bandung',
      start: '2020',
      end: '2022',
      bullets: ['Led design system'],
    },
  ],
  education: [{ school: 'Esa Unggul University', degree: 'Informatics', start: '2016', end: '2021' }],
  skills: ['React', 'TypeScript', 'Node'],
  contact: { email: 'yogi@test.com' },
  updatedAt: new Date('2024-01-01T00:00:00Z'),
};

const CV = {
  id: '33333333-3333-4333-8333-333333333333',
  userId: PROFILE.userId,
  jobTitle: 'Frontend Engineer',
  company: 'Acme',
  jobLink: null,
  jobRequirement: 'React, TypeScript, design systems',
  generatedContent: null,
  status: 'draft',
  createdAt: new Date('2024-01-01T00:00:00Z'),
  updatedAt: new Date('2024-01-01T00:00:00Z'),
};

const stubLlmEnv = () => {
  vi.stubEnv('LLM_API_KEY', 'test-key');
  vi.stubEnv('LLM_BASE_URL', 'https://llm.test/v1');
  vi.stubEnv('LLM_MODEL_CV_GENERATION', 'test-model');
};

const mockLlmContent = (content: unknown) =>
  fetchMock.mockResolvedValueOnce({
    ok: true,
    json: async () => ({
      choices: [{ message: { content: typeof content === 'string' ? content : JSON.stringify(content) } }],
    }),
  });

describe('generateCvContent', () => {
  beforeEach(() => {
    vi.resetAllMocks();
    vi.unstubAllEnvs();
  });

  it('returns validated content for flat schema-compliant response', async () => {
    stubLlmEnv();

    mockLlmContent({
      headline: 'Frontend Engineer | React',
      summary: 'Frontend engineer with React expertise',
      experience: [
        {
          company: 'Telkom',
          title: 'Senior Frontend Engineer',
          location: 'Jakarta',
          start: '2020',
          end: '2022',
          bullets: ['Led design system'],
        },
      ],
      skills: ['React', 'TypeScript'],
    });

    const result = await generateCvContent({ profile: PROFILE as never, cv: CV as never });

    expect(result.headline).toBe('Frontend Engineer | React');
    expect(result.summary).toBe('Frontend engineer with React expertise');
    expect(result.experience).toHaveLength(1);
    expect(result.skills).toEqual(['React', 'TypeScript']);
  });

  it('returns content without headline when LLM omits it', async () => {
    stubLlmEnv();

    mockLlmContent({
      summary: 'Frontend engineer with React expertise',
      experience: [],
      skills: ['React'],
    });

    const result = await generateCvContent({ profile: PROFILE as never, cv: CV as never });

    expect(result.headline).toBeUndefined();
  });

  it('strips headline when LLM returns blank string', async () => {
    stubLlmEnv();

    mockLlmContent({
      headline: '   ',
      summary: 'Frontend engineer with React expertise',
      experience: [],
      skills: ['React'],
    });

    const result = await generateCvContent({ profile: PROFILE as never, cv: CV as never });

    expect(result.headline).toBeUndefined();
  });

  it('rejects headline longer than 32 characters', async () => {
    stubLlmEnv();

    mockLlmContent({
      headline: 'A'.repeat(33),
      summary: 'Frontend engineer with React expertise',
      experience: [],
      skills: ['React'],
    });

    await expect(generateCvContent({ profile: PROFILE as never, cv: CV as never })).rejects.toThrow(
      /tidak sesuai skema/i
    );
  });

  it('headline in prompt instructs LLM to always generate fresh, not copy profile', async () => {
    stubLlmEnv();

    mockLlmContent({
      headline: 'Frontend Engineer | React',
      summary: 'Frontend engineer with React expertise',
      experience: [],
      skills: ['React'],
    });

    await generateCvContent({ profile: PROFILE as never, cv: CV as never });

    const [, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    const body = JSON.parse(String(init.body)) as { messages: { role: string; content: string }[] };
    const userPrompt = body.messages.find((m) => m.role === 'user')?.content ?? '';

    expect(userPrompt).toContain('Headline');
    expect(userPrompt).toContain('always write a new');
  });

  it('unwraps { resume: {...} } wrapper from LLM and returns valid content', async () => {
    stubLlmEnv();

    mockLlmContent({
      resume: {
        summary: 'Frontend engineer with React expertise',
        experience: [
          {
            company: 'Telkom',
            title: 'Senior Frontend Engineer',
            location: 'Jakarta',
            start: '2020',
            end: '2022',
            bullets: ['Led design system'],
          },
        ],
        education: {
          campus: 'Esa Unggul University',
          city: 'Jakarta',
          jurusan: 'Informatics Engineering',
          date: '2016-2021',
        },
        skills: ['React', 'TypeScript'],
      },
      gaps: ['No Next.js evidence'],
      schema: { summary: 'string' },
      summary: '',
      experience: [],
      skills: [],
    });

    const result = await generateCvContent({ profile: PROFILE as never, cv: CV as never });

    expect(result.summary).toBe('Frontend engineer with React expertise');
    expect(result.experience).toHaveLength(1);
    expect(result.skills).toEqual(['React', 'TypeScript']);
  });

  it('rejects wrapper without usable summary inside', async () => {
    stubLlmEnv();

    mockLlmContent({
      resume: { summary: '', experience: [], skills: [] },
      gaps: [],
      summary: '',
      experience: [],
      skills: [],
    });

    await expect(generateCvContent({ profile: PROFILE as never, cv: CV as never })).rejects.toThrow(
      /tidak sesuai skema/i
    );
  });

  it('throws when API key missing', async () => {
    vi.stubEnv('LLM_API_KEY', '');
    vi.stubEnv('LLM_BASE_URL', 'https://llm.test/v1');
    vi.stubEnv('LLM_MODEL_CV_GENERATION', 'test-model');

    await expect(generateCvContent({ profile: PROFILE as never, cv: CV as never })).rejects.toThrow(
      /API key belum dikonfigurasi/i
    );
  });

  it('throws when LLM returns empty content', async () => {
    stubLlmEnv();

    mockLlmContent('');

    await expect(generateCvContent({ profile: PROFILE as never, cv: CV as never })).rejects.toThrow(
      /respons LLM kosong/i
    );
  });

  it('throws when LLM returns non-JSON content', async () => {
    stubLlmEnv();

    mockLlmContent('Here is your resume: ...');

    await expect(generateCvContent({ profile: PROFILE as never, cv: CV as never })).rejects.toThrow(/JSON valid/i);
  });

  it('sends the multi-step resume writer prompt unchanged', async () => {
    stubLlmEnv();

    mockLlmContent({
      summary: 'Frontend engineer with React expertise',
      experience: [],
      skills: ['React'],
    });

    await generateCvContent({ profile: PROFILE as never, cv: CV as never });

    const [, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    const body = JSON.parse(String(init.body)) as { messages: { role: string; content: string }[] };
    const userPrompt = body.messages.find((m) => m.role === 'user')?.content ?? '';

    expect(userPrompt).toContain('Act as a senior hiring manager and professional resume writer');
    expect(userPrompt).toContain('STEP 1: Analyze the Job');
    expect(userPrompt).toContain('STEP 3: Write the Resume');
    expect(userPrompt).toContain('JOB TITLE: Frontend Engineer at Acme');
    expect(userPrompt).toContain('JOB DESCRIPTION: React, TypeScript, design systems');
    expect(userPrompt).toContain('Nama: Yogi Prasetya');
    expect(userPrompt).toContain('WRITING RULES');
    expect(userPrompt).toContain('must read like a human wrote it, not an AI');
    expect(userPrompt).toContain('OUTPUT: Return ONLY valid JSON that matches the schema below exactly');
    expect(userPrompt).toContain('Schema:');
    expect(userPrompt).toContain('"experience"');
    expect(userPrompt).not.toContain('STEP 4');
    expect(userPrompt).not.toContain('STEP 5');
  });
});
