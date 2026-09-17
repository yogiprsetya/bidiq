import { beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Toaster } from '~/components/ui/toast';

const useCvMock = vi.fn();
const generateCvMock = vi.fn();
const saveCvContentMock = vi.fn();
const useCreditMock = vi.fn();
const useProfileMock = vi.fn();
const paramsMock = vi.fn();

vi.mock('~/hooks/use-cv', async () => {
  const actual = await vi.importActual<typeof import('~/hooks/use-cv')>('~/hooks/use-cv');

  return {
    ...actual,
    useCv: (...args: unknown[]) => useCvMock(...args),
    generateCv: (...args: unknown[]) => generateCvMock(...args),
    saveCvContent: (...args: unknown[]) => saveCvContentMock(...args),
  };
});

vi.mock('~/hooks/use-credit', () => ({
  useCredit: (...args: unknown[]) => useCreditMock(...args),
}));

vi.mock('~/hooks/use-profile', () => ({
  useProfile: (...args: unknown[]) => useProfileMock(...args),
  upsertProfile: vi.fn().mockResolvedValue({ success: true, profile: null }),
}));

vi.mock('next/navigation', () => ({
  useParams: (...args: unknown[]) => paramsMock(...args),
  useRouter: () => ({ push: vi.fn() }),
}));

const DetailPage = (await import('./page')).default;

const renderPage = () =>
  render(
    <Toaster>
      <DetailPage />
    </Toaster>
  );

const CV_ID = '33333333-3333-4333-8333-333333333333';

const baseCv = {
  id: CV_ID,
  userId: '11111111-1111-4111-8111-111111111111',
  jobTitle: 'Frontend Engineer',
  company: 'Acme',
  jobRequirement: 'React, TypeScript, 3y exp',
  jobLink: null,
  status: 'draft',
  generatedContent: null,
  createdAt: '2026-09-10T00:00:00.000Z',
  updatedAt: '2026-09-10T00:00:00.000Z',
};

const generatedContent = {
  summary: 'Frontend engineer with 3y React experience',
  experience: [{ company: 'Acme', title: 'Frontend Engineer', start: '2022-01', bullets: ['Built X'] }],
  skills: ['React', 'TypeScript'],
};

describe('CvDetailPage', () => {
  beforeEach(() => {
    cleanup();
    vi.resetAllMocks();
    paramsMock.mockReturnValue({ id: CV_ID });
    useCreditMock.mockReturnValue({ balance: 5, isLoading: false });
    useProfileMock.mockReturnValue({ profile: null, isLoading: false, error: undefined, mutate: vi.fn() });
    useCvMock.mockReturnValue({ cv: baseCv, isLoading: false, error: undefined, mutate: vi.fn() });
  });

  it('renders loading state', () => {
    useCvMock.mockReturnValue({ cv: null, isLoading: true, error: undefined, mutate: vi.fn() });

    render(<DetailPage />);

    expect(screen.getByTestId('cv-detail-loading')).toBeDefined();
  });

  it('renders error state', () => {
    useCvMock.mockReturnValue({ cv: null, isLoading: false, error: new Error('Gagal'), mutate: vi.fn() });

    render(<DetailPage />);

    expect(screen.getByText(/gagal memuat/i)).toBeDefined();
  });

  it('renders CV details', () => {
    render(<DetailPage />);

    expect(screen.getByText('Frontend Engineer')).toBeDefined();
    expect(screen.getByText('Acme')).toBeDefined();
    expect(screen.getByText(/react, typescript/i)).toBeDefined();
  });

  it('shows remaining credit', () => {
    render(<DetailPage />);

    expect(screen.getByText(/5 credit/i)).toBeDefined();
  });

  it('calls generateCv and shows success', async () => {
    const user = userEvent.setup();
    const mutate = vi.fn();
    useCvMock.mockReturnValue({ cv: baseCv, isLoading: false, error: undefined, mutate });
    generateCvMock.mockResolvedValueOnce({
      success: true,
      cv: { ...baseCv, status: 'generated', generatedContent },
    });

    render(<DetailPage />);

    await user.click(screen.getByRole('button', { name: /generate/i }));

    await waitFor(() => expect(generateCvMock).toHaveBeenCalledWith(CV_ID));
    expect(mutate).toHaveBeenCalled();
  });

  it('shows credit habis error without calling generate', async () => {
    const user = userEvent.setup();
    useCreditMock.mockReturnValue({ balance: 0, isLoading: false });

    renderPage();

    await user.click(screen.getByRole('button', { name: /generate/i }));

    expect(await screen.findByText(/credit habis/i)).toBeDefined();
    expect(generateCvMock).not.toHaveBeenCalled();
  });

  it('shows editor when generatedContent exists', () => {
    useCvMock.mockReturnValue({
      cv: { ...baseCv, status: 'generated', generatedContent },
      isLoading: false,
      error: undefined,
      mutate: vi.fn(),
    });

    render(<DetailPage />);

    expect(screen.getByTestId('cv-preview')).toBeDefined();
    expect(screen.getByLabelText(/ringkasan/i)).toBeDefined();
    // Exact name: the help trigger beside it is labelled "Info download PDF".
    expect(screen.getByRole('button', { name: /^download$/i })).toBeDefined();
  });

  it('collapses job card when generatedContent exists and toggles open', async () => {
    const user = userEvent.setup();
    useCvMock.mockReturnValue({
      cv: { ...baseCv, status: 'generated', generatedContent },
      isLoading: false,
      error: undefined,
      mutate: vi.fn(),
    });

    render(<DetailPage />);

    expect(screen.getByTestId('job-card')).toBeDefined();
    expect(screen.queryByText(/react, typescript, 3y exp/i)).toBeNull();

    await user.click(screen.getByRole('button', { name: /buka lowongan/i }));

    expect(screen.getByText(/react, typescript, 3y exp/i)).toBeDefined();
  });

  it('keeps job card open when no generatedContent', () => {
    render(<DetailPage />);

    expect(screen.getByText(/react, typescript, 3y exp/i)).toBeDefined();
  });

  it('saves edited content via saveCvContent', async () => {
    const user = userEvent.setup();
    const mutate = vi.fn();
    useCvMock.mockReturnValue({
      cv: { ...baseCv, status: 'generated', generatedContent },
      isLoading: false,
      error: undefined,
      mutate,
    });
    saveCvContentMock.mockResolvedValueOnce({ success: true, cv: { ...baseCv, generatedContent } });

    render(<DetailPage />);

    const summary = screen.getByLabelText(/ringkasan/i);
    await user.clear(summary);
    await user.type(summary, 'Updated summary');
    await user.click(screen.getByRole('button', { name: /simpan perubahan/i }));

    await waitFor(() => expect(saveCvContentMock).toHaveBeenCalled());
    expect(mutate).toHaveBeenCalled();
  });

  it('shows server error when generate fails', async () => {
    const user = userEvent.setup();
    generateCvMock.mockResolvedValueOnce({ success: false, error: 'Insufficient credit' });

    renderPage();

    await user.click(screen.getByRole('button', { name: /generate/i }));

    expect(await screen.findByText(/insufficient credit/i)).toBeDefined();
  });
});
