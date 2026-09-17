import { beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, render, screen } from '@testing-library/react';

const { LandingHero } = await import('./landing-hero');

describe('LandingHero', () => {
  beforeEach(() => {
    cleanup();
    vi.resetAllMocks();
  });

  it('renders headline and subcopy', () => {
    render(<LandingHero />);

    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(/tanpa nulis ulang/i);
    expect(screen.getByText(/isi profil sekali/i)).toBeDefined();
  });

  it('states the flow without an interactive control', () => {
    render(<LandingHero />);

    // The hero used to render a job-link input whose value was never used.
    expect(screen.queryByRole('textbox')).toBeNull();

    const flow = screen.getByRole('list');

    expect(flow).toHaveTextContent(/isi profil/i);
    expect(flow).toHaveTextContent(/tempel lowongan/i);
    expect(flow).toHaveTextContent(/download pdf/i);
  });

  it('links the only CTA to /signin', () => {
    render(<LandingHero />);

    const cta = screen.getByTestId('landing-hero-cta');

    expect(cta.getAttribute('href')).toBe('/signin');
    expect(cta).toHaveTextContent(/buat cv tailored/i);
  });
});
