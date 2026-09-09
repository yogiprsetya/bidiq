import { describe, expect, it, vi, beforeEach } from 'vitest';
import { profileSchema } from '~/schema/profile';

const fetchMock = vi.fn();

vi.stubGlobal('fetch', fetchMock);

const { parseCvText, extractPdfText, MAX_CV_UPLOAD_BYTES } = await import('./parse-cv');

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
