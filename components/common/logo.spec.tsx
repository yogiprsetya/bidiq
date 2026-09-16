import { beforeEach, describe, expect, it } from 'vitest';
import { cleanup, render, screen } from '@testing-library/react';

import { Logo } from './logo';

describe('Logo', () => {
  beforeEach(() => {
    cleanup();
  });

  it('renders the brand wordmark image with the brand name as accessible name', () => {
    render(<Logo />);

    const mark = screen.getByRole('img', { name: 'bidiq' });

    expect(mark.getAttribute('src')).toContain('/brand/bidiq-wordmark.svg');
  });

  it('renders the white wordmark on the inverse variant', () => {
    render(<Logo variant="inverse" />);

    const mark = screen.getByRole('img', { name: 'bidiq' });

    expect(mark.getAttribute('src')).toContain('/brand/bidiq-wordmark-white.svg');
  });

  it('wraps the wordmark in a link when href is given', () => {
    render(<Logo href="/dashboard" />);

    const link = screen.getByRole('link', { name: 'bidiq' });

    expect(link.getAttribute('href')).toBe('/dashboard');
    expect(link.querySelector('img')).not.toBeNull();
  });

  it('links to home when used on the landing page', () => {
    render(<Logo href="/" />);

    expect(screen.getByRole('link', { name: 'bidiq' }).getAttribute('href')).toBe('/');
  });

  it('stays a plain image when no href is given', () => {
    render(<Logo />);

    expect(screen.queryByRole('link')).toBeNull();
  });

  it('accepts className for contextual sizing', () => {
    render(<Logo className="h-16" />);

    expect(screen.getByRole('img', { name: 'bidiq' }).className).toContain('h-16');
  });
});
