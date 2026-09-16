import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import userEvent from '@testing-library/user-event';
import { PaginationControls } from './pagination-controls';

const renderControls = (overrides: Partial<Parameters<typeof PaginationControls>[0]> = {}) => {
  const onPageChange = vi.fn();

  render(
    <PaginationControls page={1} hasNext onPageChange={onPageChange} label="Navigasi halaman" {...overrides} />
  );

  return { onPageChange };
};

describe('PaginationControls', () => {
  afterEach(cleanup);

  it('exposes the landmark under the given accessible name', () => {
    renderControls({ label: 'Navigasi halaman CV' });

    expect(screen.getByRole('navigation', { name: /navigasi halaman cv/i })).toBeDefined();
  });

  it('disables previous on the first page', () => {
    renderControls({ page: 1 });

    expect(screen.getByRole('button', { name: /sebelumnya/i })).toBeDisabled();
  });

  it('disables next when there is no next page', () => {
    renderControls({ page: 2, hasNext: false });

    expect(screen.getByRole('button', { name: /berikutnya/i })).toBeDisabled();
  });

  it('disables both buttons while busy', () => {
    renderControls({ page: 2, hasNext: true, busy: true });

    expect(screen.getByRole('button', { name: /sebelumnya/i })).toBeDisabled();
    expect(screen.getByRole('button', { name: /berikutnya/i })).toBeDisabled();
  });

  it('reports the page it was asked to move to', async () => {
    const { onPageChange } = renderControls({ page: 3, hasNext: true });
    const user = userEvent.setup();

    await user.click(screen.getByRole('button', { name: /sebelumnya/i }));
    await user.click(screen.getByRole('button', { name: /berikutnya/i }));

    expect(onPageChange).toHaveBeenNthCalledWith(1, 2);
    expect(onPageChange).toHaveBeenNthCalledWith(2, 4);
  });

  it('announces the current page politely', () => {
    renderControls({ page: 4, hasNext: true });

    const indicator = screen.getByText(/halaman 4/i);

    expect(indicator.getAttribute('aria-live')).toBe('polite');
  });

  it('gives both buttons a 44px touch target', () => {
    renderControls({ page: 2, hasNext: true });

    for (const name of [/sebelumnya/i, /berikutnya/i]) {
      expect(screen.getByRole('button', { name }).className).toMatch(/min-h-11/);
    }
  });
});
