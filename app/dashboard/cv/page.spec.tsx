import { beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

const useCvListMock = vi.fn();

vi.mock('~/hooks/use-cv-list', () => ({
  useCvList: (...args: unknown[]) => useCvListMock(...args),
}));

const CvListPage = (await import('./page')).default;

const mockList = (overrides: Record<string, unknown> = {}) => ({
  cvs: [],
  error: undefined,
  isLoading: false,
  isValidating: false,
  mutate: vi.fn(),
  updateStatus: vi.fn(),
  page: 1,
  hasNext: false,
  goToPage: vi.fn(),
  ...overrides,
});

const STATUS_OPTIONS = ['applied', 'interview', 'reject', 'ghosting'] as const;

const SAMPLE_CV = {
  id: '33333333-3333-4333-8333-333333333333',
  jobTitle: 'Frontend Engineer',
  company: 'Acme',
  status: 'draft',
};

describe('CvListPage', () => {
  beforeEach(() => {
    cleanup();
    vi.resetAllMocks();
  });

  it('renders heading and description', () => {
    useCvListMock.mockReturnValue(mockList());

    render(<CvListPage />);

    expect(screen.getByRole('heading', { name: /cv/i })).toBeDefined();
    expect(screen.getByText(/daftar cv/i)).toBeDefined();
  });

  it('shows loading state while fetching', () => {
    useCvListMock.mockReturnValue(mockList({ isLoading: true }));

    render(<CvListPage />);

    expect(screen.getByTestId('cv-list-loading')).toBeDefined();
  });

  it('shows empty state when no cvs', () => {
    useCvListMock.mockReturnValue(mockList({ cvs: [] }));

    render(<CvListPage />);

    expect(screen.getByText(/belum ada cv/i)).toBeDefined();
  });

  it('renders all cvs', () => {
    useCvListMock.mockReturnValue(
      mockList({
        cvs: [
          {
            id: '33333333-3333-4333-8333-333333333333',
            jobTitle: 'Frontend Engineer',
            company: 'Acme',
            status: 'draft',
          },
          {
            id: '44444444-4444-4444-8444-444444444444',
            jobTitle: 'Backend Engineer',
            company: 'Beta',
            status: 'generated',
          },
        ],
      })
    );

    render(<CvListPage />);

    expect(screen.getByText('Frontend Engineer')).toBeDefined();
    expect(screen.getByText('Backend Engineer')).toBeDefined();
    expect(screen.getByText('Acme')).toBeDefined();
    expect(screen.getByText('Beta')).toBeDefined();
  });

  it('renders download link per cv without debit note', () => {
    useCvListMock.mockReturnValue(
      mockList({
        cvs: [
          {
            id: '33333333-3333-4333-8333-333333333333',
            jobTitle: 'Frontend Engineer',
            company: 'Acme',
            status: 'generated',
          },
        ],
      })
    );

    render(<CvListPage />);

    const link = screen.getByRole('link', { name: /download/i });

    expect(link.getAttribute('href')).toBe('/dashboard/cv/33333333-3333-4333-8333-333333333333');
    expect(screen.getAllByText(/gratis/i).length).toBeGreaterThan(0);
  });

  it('shows error state when request fails', () => {
    useCvListMock.mockReturnValue(mockList({ error: new Error('Gagal memuat') }));

    render(<CvListPage />);

    expect(screen.getByText(/gagal memuat/i)).toBeDefined();
  });

  it('renders status dropdown per cv with 4 options', async () => {
    useCvListMock.mockReturnValue(
      mockList({
        cvs: [
          {
            id: '33333333-3333-4333-8333-333333333333',
            jobTitle: 'Frontend Engineer',
            company: 'Acme',
            status: 'applied',
          },
        ],
      })
    );

    const user = userEvent.setup();

    render(<CvListPage />);

    const triggers = screen.getAllByRole('combobox');

    expect(triggers).toHaveLength(1);

    await user.click(triggers[0]);

    for (const status of STATUS_OPTIONS) {
      expect(await screen.findByRole('option', { name: status })).toBeDefined();
    }
  });

  it('disables status dropdown and shows Generate action for draft cv', () => {
    useCvListMock.mockReturnValue(
      mockList({
        cvs: [
          {
            id: '33333333-3333-4333-8333-333333333333',
            jobTitle: 'Frontend Engineer',
            company: 'Acme',
            status: 'draft',
          },
        ],
      })
    );

    render(<CvListPage />);

    expect(screen.getByRole('combobox')).toBeDisabled();

    const generate = screen.getByRole('link', { name: /generate/i });

    expect(generate.getAttribute('href')).toBe('/dashboard/cv/33333333-3333-4333-8333-333333333333');
    expect(screen.queryByRole('link', { name: /download/i })).toBeNull();
  });

  it('calls updateStatus when selecting a new status', async () => {
    const updateStatus = vi.fn();
    useCvListMock.mockReturnValue(
      mockList({
        cvs: [
          {
            id: '33333333-3333-4333-8333-333333333333',
            jobTitle: 'Frontend Engineer',
            company: 'Acme',
            status: 'applied',
          },
        ],
        updateStatus,
      })
    );

    const user = userEvent.setup();

    render(<CvListPage />);

    await user.click(screen.getByRole('combobox'));
    await user.click(await screen.findByRole('option', { name: 'applied' }));

    await waitFor(() =>
      expect(updateStatus).toHaveBeenCalledWith('33333333-3333-4333-8333-333333333333', 'applied')
    );
  });

  it('disables previous button on the first page', () => {
    useCvListMock.mockReturnValue(mockList({ cvs: [SAMPLE_CV], page: 1, hasNext: true }));

    render(<CvListPage />);

    // The controls are anchors with `role="button"`, so `toBeDisabled()` would
    // pass vacuously here — assert the published state instead.
    expect(screen.getByRole('button', { name: /sebelumnya/i })).toHaveAttribute('aria-disabled', 'true');
  });

  it('goes to the previous page when previous is clicked', async () => {
    const goToPage = vi.fn();
    useCvListMock.mockReturnValue(mockList({ page: 3, hasNext: true, goToPage }));

    const user = userEvent.setup();

    render(<CvListPage />);

    const previous = screen.getByRole('button', { name: /sebelumnya/i });

    expect(previous).not.toHaveAttribute('aria-disabled', 'true');

    await user.click(previous);

    expect(goToPage).toHaveBeenCalledWith(2);
  });

  it('disables next button when there is no next page', () => {
    useCvListMock.mockReturnValue(mockList({ page: 2, hasNext: false }));

    render(<CvListPage />);

    expect(screen.getByRole('button', { name: /berikutnya/i })).toHaveAttribute('aria-disabled', 'true');
  });

  it('goes to the next page when next is clicked', async () => {
    const goToPage = vi.fn();
    useCvListMock.mockReturnValue(mockList({ cvs: [SAMPLE_CV], page: 1, hasNext: true, goToPage }));

    const user = userEvent.setup();

    render(<CvListPage />);

    await user.click(screen.getByRole('button', { name: /berikutnya/i }));

    expect(goToPage).toHaveBeenCalledWith(2);
  });

  it('shows the current page in the indicator', () => {
    useCvListMock.mockReturnValue(mockList({ page: 4, hasNext: true }));

    render(<CvListPage />);

    expect(screen.getByText(/halaman 4/i)).toBeDefined();
  });

  it('gives pagination buttons a 44px touch target', () => {
    useCvListMock.mockReturnValue(mockList({ page: 2, hasNext: true }));

    render(<CvListPage />);

    for (const name of [/sebelumnya/i, /berikutnya/i]) {
      expect(screen.getByRole('button', { name }).className).toMatch(/min-h-11/);
    }
  });
  it('hides pagination controls when the first page is empty', () => {
    useCvListMock.mockReturnValue(mockList({ cvs: [], page: 1, hasNext: false }));

    render(<CvListPage />);

    expect(screen.queryByRole('button', { name: /sebelumnya/i })).toBeNull();
    expect(screen.queryByRole('button', { name: /berikutnya/i })).toBeNull();
  });

  it('shows an out-of-range notice on an empty later page', () => {
    useCvListMock.mockReturnValue(mockList({ cvs: [], page: 3, hasNext: false }));

    render(<CvListPage />);

    expect(screen.getByText(/halaman ini kosong/i)).toBeDefined();
    expect(screen.queryByText(/belum ada cv/i)).toBeNull();
    expect(screen.getByRole('button', { name: /sebelumnya/i })).not.toHaveAttribute('aria-disabled', 'true');
  });

  it('disables both pagination buttons while the next page loads', () => {
    useCvListMock.mockReturnValue(mockList({ cvs: [SAMPLE_CV], page: 2, hasNext: true, isValidating: true }));

    render(<CvListPage />);

    expect(screen.getByRole('button', { name: /sebelumnya/i })).toHaveAttribute('aria-disabled', 'true');
    expect(screen.getByRole('button', { name: /berikutnya/i })).toHaveAttribute('aria-disabled', 'true');
  });

  it('marks the list busy while the next page loads', () => {
    useCvListMock.mockReturnValue(mockList({ cvs: [SAMPLE_CV], isValidating: true }));

    render(<CvListPage />);

    expect(screen.getByTestId('cv-list').getAttribute('aria-busy')).toBe('true');
  });

  it('does not mark the list busy when idle', () => {
    useCvListMock.mockReturnValue(mockList({ cvs: [SAMPLE_CV], isValidating: false }));

    render(<CvListPage />);

    expect(screen.getByTestId('cv-list').getAttribute('aria-busy')).toBe('false');
  });

  it('renders a distinct badge variant per status', () => {
    const statuses = ['draft', 'generated', 'applied', 'interview', 'reject', 'ghosting'] as const;
    const classByStatus = new Map<string, string>();

    for (const status of statuses) {
      cleanup();
      useCvListMock.mockReturnValue(
        mockList({
          cvs: [
            { id: '33333333-3333-4333-8333-333333333333', jobTitle: 'Frontend Engineer', company: 'Acme', status },
          ],
        })
      );

      render(<CvListPage />);

      const badge = screen.getByTestId('cv-status-badge-33333333-3333-4333-8333-333333333333');

      expect(badge).toHaveTextContent(status);
      classByStatus.set(status, badge.className);
    }

    // Every status has to be tellable apart at a glance: draft and generated
    // used to share one badge, so the list could not show which CV still needs
    // a generate.
    expect(new Set(classByStatus.values()).size).toBe(statuses.length);
    expect(classByStatus.get('reject')).toMatch(/bg-destructive/);
    expect(classByStatus.get('interview')).toMatch(/bg-accent/);
  });
});
