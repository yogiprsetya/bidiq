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

// The controls are anchors with `role="button"` (see PaginationPrevious/Next), so
// `toBeDisabled()` is useless here: jest-dom only honours form tags, and on an
// `<a>` the negated form would pass vacuously. Assert the published state.
const expectDisabled = (name: RegExp) => {
  expect(screen.getByRole('button', { name })).toHaveAttribute('aria-disabled', 'true');
};

const expectEnabled = (name: RegExp) => {
  expect(screen.getByRole('button', { name })).not.toHaveAttribute('aria-disabled', 'true');
};

describe('PaginationControls', () => {
  afterEach(cleanup);

  it('exposes the landmark under the given accessible name', () => {
    renderControls({ label: 'Navigasi halaman CV' });

    expect(screen.getByRole('navigation', { name: /navigasi halaman cv/i })).toBeDefined();
  });

  it('disables previous on the first page', () => {
    renderControls({ page: 1, hasNext: true });

    expectDisabled(/sebelumnya/i);
  });

  it('disables next when there is no next page', () => {
    renderControls({ page: 2, hasNext: false });

    expectDisabled(/berikutnya/i);
  });

  it('disables both controls while busy', () => {
    renderControls({ page: 2, hasNext: true, busy: true });

    expectDisabled(/sebelumnya/i);
    expectDisabled(/berikutnya/i);
  });

  it('leaves both controls available mid-list', () => {
    renderControls({ page: 2, hasNext: true });

    expectEnabled(/sebelumnya/i);
    expectEnabled(/berikutnya/i);
  });

  it('reports the page it was asked to move to', async () => {
    const { onPageChange } = renderControls({ page: 3, hasNext: true });
    const user = userEvent.setup();

    await user.click(screen.getByRole('button', { name: /sebelumnya/i }));
    await user.click(screen.getByRole('button', { name: /berikutnya/i }));

    expect(onPageChange).toHaveBeenNthCalledWith(1, 2);
    expect(onPageChange).toHaveBeenNthCalledWith(2, 4);
  });

  it('does not navigate past the first page when previous is activated while disabled', async () => {
    const { onPageChange } = renderControls({ page: 1, hasNext: true });
    const user = userEvent.setup();

    await user.click(screen.getByRole('button', { name: /sebelumnya/i }));

    expect(onPageChange).not.toHaveBeenCalled();
  });

  it('does not navigate past the last page when next is activated while disabled', async () => {
    const { onPageChange } = renderControls({ page: 2, hasNext: false });
    const user = userEvent.setup();

    await user.click(screen.getByRole('button', { name: /berikutnya/i }));

    expect(onPageChange).not.toHaveBeenCalled();
  });

  it('blocks activation while busy', async () => {
    const { onPageChange } = renderControls({ page: 2, hasNext: true, busy: true });
    const user = userEvent.setup();

    await user.click(screen.getByRole('button', { name: /sebelumnya/i }));
    await user.click(screen.getByRole('button', { name: /berikutnya/i }));

    expect(onPageChange).not.toHaveBeenCalled();
  });

  it('keeps disabled controls out of the tab order', () => {
    renderControls({ page: 1, hasNext: true });

    expect(screen.getByRole('button', { name: /sebelumnya/i })).toHaveAttribute('tabindex', '-1');
    expect(screen.getByRole('button', { name: /berikutnya/i })).toHaveAttribute('tabindex', '0');
  });

  it('announces the current page politely', () => {
    renderControls({ page: 4, hasNext: true });

    const indicator = screen.getByText(/halaman 4/i);

    expect(indicator.getAttribute('aria-live')).toBe('polite');
  });

  it('gives both controls a 44px touch target', () => {
    renderControls({ page: 2, hasNext: true });

    for (const name of [/sebelumnya/i, /berikutnya/i]) {
      expect(screen.getByRole('button', { name }).className).toMatch(/min-h-11/);
    }
  });
});
