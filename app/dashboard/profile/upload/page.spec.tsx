import { beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

const fetchMock = vi.fn();
vi.stubGlobal('fetch', fetchMock);

const upsertProfileMock = vi.fn();
const replaceMock = vi.fn();

vi.mock('next/navigation', () => ({
  useRouter: () => ({ replace: replaceMock, push: vi.fn() }),
  usePathname: () => '/dashboard/profile/upload',
}));

vi.mock('~/hooks/use-profile', async () => {
  const actual = await vi.importActual<typeof import('~/hooks/use-profile')>('~/hooks/use-profile');

  return { ...actual, upsertProfile: (...args: unknown[]) => upsertProfileMock(...args) };
});

const UploadPage = (await import('./page')).default;

const parsedProfile = {
  fullName: 'Budi Santoso',
  headline: 'Engineer',
  summary: 'Experienced',
  experience: [],
  education: [],
  skills: ['React'],
  contact: {},
};

const mockParseSuccess = () => {
  fetchMock.mockResolvedValueOnce({
    ok: true,
    json: async () => ({ success: true, data: { profile: parsedProfile } }),
  });
};

describe('UploadPage', () => {
  beforeEach(() => {
    cleanup();
    vi.resetAllMocks();
  });

  it('renders heading and file input', () => {
    render(<UploadPage />);

    expect(screen.getByRole('heading', { name: /upload cv/i })).toBeDefined();
    expect(screen.getByLabelText(/file cv/i)).toBeDefined();
    expect(screen.getByRole('button', { name: /parse/i })).toBeDefined();
  });

  it('links ke /dashboard/profile', () => {
    render(<UploadPage />);

    expect(screen.getByRole('link', { name: /lihat profil/i }).getAttribute('href')).toBe('/dashboard/profile');
  });

  it('shows error when parsing without file', async () => {
    const user = userEvent.setup();

    render(<UploadPage />);

    await user.click(screen.getByRole('button', { name: /parse/i }));

    expect(await screen.findByRole('alert')).toHaveTextContent(/pilih file cv terlebih dahulu/i);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('rejects file larger than 5MB without fetching', async () => {
    const user = userEvent.setup();

    render(<UploadPage />);

    const bigBytes = new Uint8Array(5 * 1024 * 1024 + 1);
    const bigFile = new File([bigBytes], 'big.pdf', { type: 'application/pdf' });
    const input = screen.getByLabelText(/file cv/i) as HTMLInputElement;

    await user.upload(input, bigFile);
    await user.click(screen.getByRole('button', { name: /parse/i }));

    expect(await screen.findByRole('alert')).toHaveTextContent(/melebihi 5MB/i);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('posts file and shows preview on success', async () => {
    const user = userEvent.setup();
    mockParseSuccess();

    render(<UploadPage />);

    const pdfFile = new File([new TextEncoder().encode('%PDF-1.4')], 'cv.pdf', { type: 'application/pdf' });

    await user.upload(screen.getByLabelText(/file cv/i), pdfFile);
    await user.click(screen.getByRole('button', { name: /parse/i }));

    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(1));
    expect(fetchMock).toHaveBeenCalledWith('/api/profile/parse', expect.objectContaining({ method: 'POST' }));
    expect(await screen.findByTestId('parse-preview')).toBeDefined();
    expect(screen.getByText('Budi Santoso')).toBeDefined();
    expect(screen.getByRole('button', { name: /simpan/i })).toBeDefined();
  });

  it('shows error when parse fails', async () => {
    const user = userEvent.setup();
    fetchMock.mockResolvedValueOnce({
      ok: false,
      json: async () => ({ success: false, error: { message: 'PDF tidak valid' } }),
    });

    render(<UploadPage />);

    const pdfFile = new File([new TextEncoder().encode('x')], 'cv.pdf', { type: 'application/pdf' });

    await user.upload(screen.getByLabelText(/file cv/i), pdfFile);
    await user.click(screen.getByRole('button', { name: /parse/i }));

    expect(await screen.findByText(/PDF tidak valid/i)).toBeDefined();
  });

  it('confirms before save and shows success', async () => {
    const user = userEvent.setup();
    mockParseSuccess();
    upsertProfileMock.mockResolvedValueOnce({
      success: true,
      profile: { userId: '11111111-1111-4111-8111-111111111111', ...parsedProfile },
    });

    render(<UploadPage />);

    const pdfFile = new File([new TextEncoder().encode('%PDF-1.4')], 'cv.pdf', { type: 'application/pdf' });

    await user.upload(screen.getByLabelText(/file cv/i), pdfFile);
    await user.click(screen.getByRole('button', { name: /parse/i }));

    const saveButton = await screen.findByRole('button', { name: /simpan/i });

    await user.click(saveButton);

    await waitFor(() => expect(upsertProfileMock).toHaveBeenCalledTimes(1));
    expect(upsertProfileMock).toHaveBeenCalledWith(expect.objectContaining({ fullName: 'Budi Santoso' }));
    expect(await screen.findByText(/tersimpan/i)).toBeDefined();
    expect(replaceMock).toHaveBeenCalledWith('/dashboard');
  });

  it('allows canceling parsed preview to reset state', async () => {
    const user = userEvent.setup();
    mockParseSuccess();

    render(<UploadPage />);

    const pdfFile = new File([new TextEncoder().encode('%PDF-1.4')], 'cv.pdf', { type: 'application/pdf' });

    await user.upload(screen.getByLabelText(/file cv/i), pdfFile);
    await user.click(screen.getByRole('button', { name: /parse/i }));

    expect(await screen.findByTestId('parse-preview')).toBeDefined();
    const cancelButton = screen.getByRole('button', { name: /batal/i });
    await user.click(cancelButton);

    expect(screen.queryByTestId('parse-preview')).toBeNull();
  });
});
