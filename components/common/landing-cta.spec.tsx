import { beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, render, screen } from '@testing-library/react';

const { LandingCta } = await import('./landing-cta');

describe('LandingCta', () => {
  beforeEach(() => {
    cleanup();
    vi.resetAllMocks();
  });

  it('renders final CTA heading', () => {
    render(<LandingCta />);

    expect(screen.getByRole('heading', { level: 2 })).toHaveTextContent(/beneran match/i);
  });

  it('renders CTA button linking to /signin', () => {
    render(<LandingCta />);

    const cta = screen.getByTestId('landing-cta-button');

    expect(cta.getAttribute('href')).toBe('/signin');
    expect(cta).toHaveTextContent(/buat cv tailored/i);
  });

  it('renders the white wordmark on the primary panel', () => {
    render(<LandingCta />);

    expect(screen.getByRole('img', { name: 'bidiq' }).getAttribute('src')).toContain(
      '/brand/bidiq-wordmark-white.svg'
    );
  });
});
