import { beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, render, screen } from '@testing-library/react';

const { LandingPricing } = await import('./landing-pricing');

describe('LandingPricing', () => {
  beforeEach(() => {
    cleanup();
    vi.resetAllMocks();
  });

  it('renders section heading', () => {
    render(<LandingPricing />);

    expect(screen.getByRole('heading', { level: 2 })).toHaveTextContent(/download selalu gratis/i);
  });

  it('renders package price and credits', () => {
    render(<LandingPricing />);

    expect(screen.getByTestId('landing-pricing-card')).toHaveTextContent(/Rp25\.?000/i);
    expect(screen.getByTestId('landing-pricing-card')).toHaveTextContent(/5 credit/i);
    expect(screen.getByTestId('landing-pricing-card')).toHaveTextContent(/qris/i);
  });

  it('states regen costs 1 credit and re-download is free', () => {
    render(<LandingPricing />);

    expect(screen.getByTestId('landing-pricing')).toHaveTextContent(/1 generate = 1 credit/i);
    expect(screen.getByTestId('landing-pricing')).toHaveTextContent(/generate ulang kena 1 credit lagi/i);
    expect(screen.getByTestId('landing-pricing')).toHaveTextContent(/nggak motong credit/i);
  });

  it('renders CTA linking to /signin', () => {
    render(<LandingPricing />);

    const cta = screen.getByTestId('landing-pricing-cta');

    expect(cta.getAttribute('href')).toBe('/signin');
  });
});
