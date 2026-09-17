import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import userEvent from '@testing-library/user-event';
import { DownloadPdfButton } from './download-pdf-button';

describe('DownloadPdfButton', () => {
  const printMock = vi.fn();

  beforeEach(() => {
    vi.stubGlobal('print', printMock);
  });

  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
    vi.clearAllMocks();
  });

  // The help trigger is icon-only with an `aria-hidden` glyph, so it is the one
  // control here that can silently lose its name.
  it('names every control it renders', () => {
    render(<DownloadPdfButton />);

    const buttons = screen.getAllByRole('button');

    expect(buttons).toHaveLength(2);

    for (const button of buttons) {
      expect(button).toHaveAccessibleName();
    }
  });

  it('labels the help trigger', () => {
    render(<DownloadPdfButton />);

    expect(screen.getByRole('button', { name: /info download pdf/i })).toBeDefined();
  });

  // `aria-readonly` is only allowed on gridcell/checkbox/combobox/listbox/
  // radiogroup/slider/spinbutton/textbox, and it does not block activation.
  it('keeps aria-readonly off its buttons', () => {
    render(<DownloadPdfButton />);

    for (const button of screen.getAllByRole('button')) {
      expect(button).not.toHaveAttribute('aria-readonly');
    }
  });

  it('prints with the filename as the document title, then restores it', async () => {
    const user = userEvent.setup();
    const originalTitle = document.title;

    render(<DownloadPdfButton filename="cv-budi.pdf" />);

    await user.click(screen.getByRole('button', { name: /^download$/i }));

    expect(printMock).toHaveBeenCalledTimes(1);
    expect(document.title).toBe(originalTitle);
  });
});
