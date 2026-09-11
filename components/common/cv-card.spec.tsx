import { beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

const { CvCard } = await import('./cv-card');

const baseCv = {
  id: '33333333-3333-4333-8333-333333333333',
  jobTitle: 'Frontend Engineer',
  company: 'Acme',
  status: 'draft',
};

describe('CvCard', () => {
  beforeEach(() => {
    cleanup();
    vi.resetAllMocks();
  });

  it('renders jobTitle, company, status badge, and download link', () => {
    render(<CvCard cv={baseCv} />);

    expect(screen.getByText('Frontend Engineer')).toBeDefined();
    expect(screen.getByText('Acme')).toBeDefined();
    expect(screen.getByTestId(`cv-status-badge-${baseCv.id}`)).toHaveTextContent('draft');

    const link = screen.getByRole('link', { name: /download/i });

    expect(link.getAttribute('href')).toBe(`/api/cv/${baseCv.id}/pdf`);
    expect(screen.getByText(/gratis/i)).toBeDefined();
  });

  it('hides status select by default', () => {
    render(<CvCard cv={baseCv} />);

    expect(screen.queryByRole('combobox')).toBeNull();
  });

  it('renders status select with 5 options when enabled', async () => {
    const user = userEvent.setup();

    render(<CvCard cv={baseCv} showStatusSelect onStatusChange={vi.fn()} />);

    await user.click(screen.getByRole('combobox'));

    for (const status of ['draft', 'applied', 'interview', 'reject', 'ghosting']) {
      expect(await screen.findByRole('option', { name: status })).toBeDefined();
    }
  });

  it('calls onStatusChange when selecting a new status', async () => {
    const onStatusChange = vi.fn();
    const user = userEvent.setup();

    render(<CvCard cv={baseCv} showStatusSelect onStatusChange={onStatusChange} />);

    await user.click(screen.getByRole('combobox'));
    await user.click(await screen.findByRole('option', { name: 'applied' }));

    await waitFor(() => expect(onStatusChange).toHaveBeenCalledWith(baseCv.id, 'applied'));
  });
});
