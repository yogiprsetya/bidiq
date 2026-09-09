import { beforeEach, describe, expect, it, vi } from 'vitest';

const getSessionUserIdMock = vi.fn();
const extractPdfTextMock = vi.fn();
const parseCvTextMock = vi.fn();
const dbMock = {
  insert: vi.fn(),
};

vi.mock('~/utils/server-auth', () => ({
  getSessionUserId: (...args: unknown[]) => getSessionUserIdMock(...args),
}));

vi.mock('~/config/db', () => ({
  db: dbMock,
}));

vi.mock('~/utils/llm/parse-cv', () => ({
  MAX_CV_UPLOAD_BYTES: 5 * 1024 * 1024,
  extractPdfText: (...args: unknown[]) => extractPdfTextMock(...args),
  parseCvText: (...args: unknown[]) => parseCvTextMock(...args),
}));

const { POST } = await import('./route');

const USER_ID = '11111111-1111-4111-8111-111111111111';

const mockSession = (userId?: string) => {
  getSessionUserIdMock.mockResolvedValue(userId ?? null);
};

const pdfBytes = new TextEncoder().encode('%PDF-1.4\n(Budi) Tj\n');
const pdfFile = new File([pdfBytes], 'cv.pdf', { type: 'application/pdf' });

const makeRequest = (file?: File | null) => {
  const formData = new FormData();

  if (file) formData.set('file', file);

  return new Request('http://localhost/api/profile/parse', {
    method: 'POST',
    body: formData,
  });
};

describe('POST /api/profile/parse', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('returns 401 when unauthenticated', async () => {
    mockSession(undefined);

    const response = await POST(makeRequest(pdfFile));

    expect(response.status).toBe(401);
    expect(extractPdfTextMock).not.toHaveBeenCalled();
    expect(parseCvTextMock).not.toHaveBeenCalled();
  });

  it('returns 400 when no file uploaded', async () => {
    mockSession(USER_ID);

    const response = await POST(makeRequest(null));
    const body = await response.json();

    expect(response.status).toBe(400);
    expect(body.error.code).toBe('BAD_REQUEST');
    expect(extractPdfTextMock).not.toHaveBeenCalled();
  });

  it('returns 400 when file exceeds 5MB', async () => {
    mockSession(USER_ID);

    const bigBytes = new Uint8Array(5 * 1024 * 1024 + 1);
    bigBytes[0] = 37; // %
    bigBytes[1] = 80; // P
    bigBytes[2] = 68; // D
    bigBytes[3] = 70; // F
    const bigFile = new File([bigBytes], 'big.pdf', { type: 'application/pdf' });

    const response = await POST(makeRequest(bigFile));
    const body = await response.json();

    expect(response.status).toBe(400);
    expect(body.error.message).toMatch(/5MB/i);
    expect(extractPdfTextMock).not.toHaveBeenCalled();
  });

  it('returns 400 when PDF is invalid', async () => {
    mockSession(USER_ID);
    extractPdfTextMock.mockImplementation(() => {
      throw new Error('PDF tidak valid: magic bytes tidak ditemukan');
    });

    const response = await POST(makeRequest(pdfFile));
    const body = await response.json();

    expect(response.status).toBe(400);
    expect(body.error.message).toMatch(/PDF tidak valid/i);
    expect(parseCvTextMock).not.toHaveBeenCalled();
  });

  it('returns 500 when LLM parsing fails', async () => {
    mockSession(USER_ID);
    extractPdfTextMock.mockReturnValue('Budi Santoso Engineer');
    parseCvTextMock.mockRejectedValue(new Error('Gagal mem-parse CV: upstream boom'));

    const response = await POST(makeRequest(pdfFile));
    const body = await response.json();

    expect(response.status).toBe(500);
    expect(body.error.message).toMatch(/Gagal mem-parse/i);
    expect(dbMock.insert).not.toHaveBeenCalled();
  });

  it('returns 200 with saved profile and upserts on success', async () => {
    mockSession(USER_ID);
    extractPdfTextMock.mockReturnValue('Budi Santoso Engineer React');
    const parsed = {
      fullName: 'Budi Santoso',
      headline: 'Engineer',
      summary: 'Experienced',
      experience: [],
      education: [],
      skills: ['React'],
      contact: {},
    };
    parseCvTextMock.mockResolvedValue(parsed);

    const saved = { userId: USER_ID, ...parsed };
    dbMock.insert.mockReturnValueOnce({
      values: vi.fn().mockReturnValueOnce({
        onConflictDoUpdate: vi.fn().mockReturnValueOnce({
          returning: vi.fn().mockResolvedValueOnce([saved]),
        }),
      }),
    });

    const response = await POST(makeRequest(pdfFile));
    const body = await response.json();

    expect(response.status).toBe(200);
    expect(body.success).toBe(true);
    expect(body.data.profile).toEqual(saved);
    expect(extractPdfTextMock).toHaveBeenCalledOnce();
    expect(parseCvTextMock).toHaveBeenCalledWith('Budi Santoso Engineer React');
    expect(dbMock.insert).toHaveBeenCalledOnce();
  });
});
