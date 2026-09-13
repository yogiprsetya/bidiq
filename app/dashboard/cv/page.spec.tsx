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
  mutate: vi.fn(),
  updateStatus: vi.fn(),
  ...overrides,
});

const STATUS_OPTIONS = ['draft', 'applied', 'interview', 'reject', 'ghosting'] as const;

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

    expect(link.getAttribute('href')).toBe('/api/cv/33333333-3333-4333-8333-333333333333/pdf');
    expect(screen.getAllByText(/gratis/i).length).toBeGreaterThan(0);
  });

  it('shows error state when request fails', () => {
    useCvListMock.mockReturnValue(mockList({ error: new Error('Gagal memuat') }));

    render(<CvListPage />);

    expect(screen.getByText(/gagal memuat/i)).toBeDefined();
  });

  it('renders status dropdown per cv with 5 options', async () => {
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

  it('renders badge variant per status', () => {
    const cases: Array<[string, RegExp]> = [
      ['draft', /bg-secondary/],
      ['applied', /bg-info text-info-foreground/],
      ['interview', /bg-primary text-primary-foreground/],
      ['reject', /bg-destructive/],
      ['ghosting', /border-border/],
    ];

    for (const [status, pattern] of cases) {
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
      expect(badge.className).toMatch(pattern);
    }
  });
});
