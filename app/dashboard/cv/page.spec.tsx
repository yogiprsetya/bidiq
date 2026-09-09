import { beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, render, screen } from '@testing-library/react';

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
  ...overrides,
});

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
          { id: 1, jobTitle: 'Frontend Engineer', company: 'Acme', status: 'draft' },
          { id: 2, jobTitle: 'Backend Engineer', company: 'Beta', status: 'generated' },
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
        cvs: [{ id: 1, jobTitle: 'Frontend Engineer', company: 'Acme', status: 'generated' }],
      })
    );

    render(<CvListPage />);

    const link = screen.getByRole('link', { name: /download/i });

    expect(link.getAttribute('href')).toBe('/api/cv/1/pdf');
    expect(screen.getAllByText(/gratis/i).length).toBeGreaterThan(0);
  });

  it('shows error state when request fails', () => {
    useCvListMock.mockReturnValue(mockList({ error: new Error('Gagal memuat') }));

    render(<CvListPage />);

    expect(screen.getByText(/gagal memuat/i)).toBeDefined();
  });
});
