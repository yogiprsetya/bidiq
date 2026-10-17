import { describe, expect, it, vi, beforeEach } from 'vitest';
import { profileSchema } from '~/schema/profile';

const fetchMock = vi.fn();

vi.stubGlobal('fetch', fetchMock);

const { parseCvText, extractPdfText, isPdfTextGarbled, MAX_CV_UPLOAD_BYTES } = await import('./parse-cv');

describe('MAX_CV_UPLOAD_BYTES', () => {
  it('caps upload at 5MB', () => {
    expect(MAX_CV_UPLOAD_BYTES).toBe(5 * 1024 * 1024);
  });
});

describe('extractPdfText', () => {
  it('rejects non-PDF magic bytes', () => {
    const bytes = new TextEncoder().encode('not a pdf at all');

    expect(() => extractPdfText(bytes)).toThrow(/PDF tidak valid/i);
  });

  it('extracts parenthesized text from minimal PDF', () => {
    const pdf = '%PDF-1.4\n1 0 obj\n(Budi Santoso) Tj\n(Engineer) Tj\nendobj\ntrailer';
    const bytes = new TextEncoder().encode(pdf);

    const text = extractPdfText(bytes);

    expect(text).toMatch(/Budi Santoso/);
    expect(text).toMatch(/Engineer/);
  });

  it('throws when PDF holds no readable text', () => {
    const bytes = new TextEncoder().encode('%PDF-1.4\n%%EOF');

    expect(() => extractPdfText(bytes)).toThrow(/Gagal membaca/i);
  });
});

describe('isPdfTextGarbled', () => {
  it('flags spaced single-char subset-font output', () => {
    const garbled = Array(30).fill('D').join(' ') + ' 3URIHVVLRQDO ([SHULHQFH';

    expect(isPdfTextGarbled(garbled)).toBe(true);
  });

  it('accepts normal CV text with contact signal', () => {
    const text = 'Yogi Prasetya\nFrontend Engineer\nExperience at Telkom\nbudi@mail.com\nReact Node';

    expect(isPdfTextGarbled(text)).toBe(false);
  });

  it('flags long text without CV signal', () => {
    const text = Array(60).fill('Xqztwv').join(' ');

    expect(isPdfTextGarbled(text)).toBe(true);
  });
});

describe('parseCvText', () => {
  beforeEach(() => {
    vi.resetAllMocks();
    vi.unstubAllEnvs();
  });

  it('posts CV text to OpenAI-compatible endpoint and returns validated profile', async () => {
    vi.stubEnv('LLM_API_KEY', 'test-key');
    vi.stubEnv('LLM_BASE_URL', 'https://llm.test/v1');
    vi.stubEnv('LLM_MODEL_PDF_PARSING', 'test-model');

    const profile = {
      fullName: 'Budi Santoso',
      headline: 'Engineer',
      summary: 'Experienced',
      experience: [],
      education: [],
      skills: ['React'],
      contact: {},
    };

    fetchMock.mockResolvedValueOnce({
      ok: true,
      json: async () => ({
        choices: [{ message: { content: JSON.stringify(profile) } }],
      }),
    });

    const result = await parseCvText('Budi Santoso Engineer React');

    expect(fetchMock).toHaveBeenCalledOnce();
    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(url).toMatch(/chat\/completions/);
    expect(init.method).toBe('POST');
    expect(profileSchema.safeParse(result).success).toBe(true);
    expect(result.fullName).toBe('Budi Santoso');
  });

  it('sanitizes null strings and non-URL links from LLM output', async () => {
    vi.stubEnv('LLM_API_KEY', 'test-key');
    vi.stubEnv('LLM_BASE_URL', 'https://llm.test/v1');
    vi.stubEnv('LLM_MODEL_PDF_PARSING', 'test-model');

    fetchMock.mockResolvedValueOnce({
      ok: true,
      json: async () => ({
        choices: [
          {
            message: {
              content: JSON.stringify({
                fullName: 'Yogi Prasetya',
                headline: null,
                summary: null,
                experience: [],
                education: [],
                skills: ['React'],
                contact: {
                  email: 'yogiprsetya@gmail.com',
                  phone: '083873087154',
                  location: 'Jakarta, Indonesia',
                  links: ['Linkedin', 'Github'],
                },
              }),
            },
          },
        ],
      }),
    });

    const result = await parseCvText('Yogi Prasetya Jakarta');

    expect(result.fullName).toBe('Yogi Prasetya');
    expect(result.headline).toBe('');
    expect(result.summary).toBe('');
    expect(result.contact.links).toEqual([]);
    expect(profileSchema.safeParse(result).success).toBe(true);
  });

  it('normalizes legacy and object links from LLM output, capped at 3', async () => {
    vi.stubEnv('LLM_API_KEY', 'test-key');
    vi.stubEnv('LLM_BASE_URL', 'https://llm.test/v1');
    vi.stubEnv('LLM_MODEL_PDF_PARSING', 'test-model');

    fetchMock.mockResolvedValueOnce({
      ok: true,
      json: async () => ({
        choices: [
          {
            message: {
              content: JSON.stringify({
                fullName: 'Budi Santoso',
                experience: [],
                education: [],
                skills: [],
                contact: {
                  links: [
                    'https://www.linkedin.com/in/budi',
                    { link: 'https://github.com/budi', label: 'GitHub' },
                    { link: 'javascript:alert(1)', label: 'Evil' },
                    { link: 'https://budi.dev', label: 'Portfolio' },
                    { link: 'https://extra.dev', label: 'Extra' },
                  ],
                },
              }),
            },
          },
        ],
      }),
    });

    const result = await parseCvText('Budi Santoso');

    expect(result.contact.links).toEqual([
      { link: 'https://www.linkedin.com/in/budi', label: 'linkedin.com' },
      { link: 'https://github.com/budi', label: 'GitHub' },
      { link: 'https://budi.dev', label: 'Portfolio' },
    ]);
  });

  it('throws when API key missing', async () => {
    vi.stubEnv('LLM_API_KEY', '');
    vi.stubEnv('LLM_BASE_URL', 'https://llm.test/v1');
    vi.stubEnv('LLM_MODEL_PDF_PARSING', 'test-model');

    await expect(parseCvText('some cv text')).rejects.toThrow(/API key/i);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('throws when base URL missing', async () => {
    vi.stubEnv('LLM_API_KEY', 'test-key');
    vi.stubEnv('LLM_BASE_URL', '');
    vi.stubEnv('LLM_MODEL_PDF_PARSING', 'test-model');

    await expect(parseCvText('some cv text')).rejects.toThrow(/base URL/i);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('throws when model missing', async () => {
    vi.stubEnv('LLM_API_KEY', 'test-key');
    vi.stubEnv('LLM_BASE_URL', 'https://llm.test/v1');
    vi.stubEnv('LLM_MODEL_PDF_PARSING', '');

    await expect(parseCvText('some cv text')).rejects.toThrow(/model/i);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('throws on empty text', async () => {
    vi.stubEnv('LLM_API_KEY', 'test-key');
    vi.stubEnv('LLM_BASE_URL', 'https://llm.test/v1');
    vi.stubEnv('LLM_MODEL_PDF_PARSING', 'test-model');

    await expect(parseCvText('   ')).rejects.toThrow(/kosong/i);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('throws when LLM returns invalid JSON', async () => {
    vi.stubEnv('LLM_API_KEY', 'test-key');
    vi.stubEnv('LLM_BASE_URL', 'https://llm.test/v1');
    vi.stubEnv('LLM_MODEL_PDF_PARSING', 'test-model');

    fetchMock.mockResolvedValueOnce({
      ok: true,
      json: async () => ({
        choices: [{ message: { content: 'not-json{{{' } }],
      }),
    });

    await expect(parseCvText('Budi Santoso')).rejects.toThrow(/JSON/i);
  });

  it('throws when LLM JSON fails profile schema', async () => {
    vi.stubEnv('LLM_API_KEY', 'test-key');
    vi.stubEnv('LLM_BASE_URL', 'https://llm.test/v1');
    vi.stubEnv('LLM_MODEL_PDF_PARSING', 'test-model');

    fetchMock.mockResolvedValueOnce({
      ok: true,
      json: async () => ({
        choices: [{ message: { content: JSON.stringify({ headline: 'a'.repeat(300) }) } }],
      }),
    });

    await expect(parseCvText('Budi Santoso')).rejects.toThrow(/profil/i);
  });

  it('throws when LLM endpoint errors', async () => {
    vi.stubEnv('LLM_API_KEY', 'test-key');
    vi.stubEnv('LLM_BASE_URL', 'https://llm.test/v1');
    vi.stubEnv('LLM_MODEL_PDF_PARSING', 'test-model');

    fetchMock.mockResolvedValueOnce({
      ok: false,
      status: 500,
      json: async () => ({ error: { message: 'upstream boom' } }),
    });

    await expect(parseCvText('Budi Santoso')).rejects.toThrow(/Gagal mem-parse/i);
  });
});
