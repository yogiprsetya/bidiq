import { beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, render, screen } from '@testing-library/react';

const Home = (await import('./page')).default;

describe('HomePage', () => {
  beforeEach(() => {
    cleanup();
    vi.resetAllMocks();
  });

  it('renders all four landing sections', () => {
    render(<Home />);

    expect(screen.getByTestId('landing-hero')).toBeDefined();
    expect(screen.getByTestId('landing-steps')).toBeDefined();
    expect(screen.getByTestId('landing-pricing')).toBeDefined();
    expect(screen.getByTestId('landing-cta')).toBeDefined();
  });

  it('routes all primary CTAs to /signin', () => {
    render(<Home />);

    const heroCta = screen.getByTestId('landing-hero-cta');
    const pricingCta = screen.getByTestId('landing-pricing-cta');
    const finalCta = screen.getByTestId('landing-cta-button');

    expect(heroCta.getAttribute('href')).toBe('/signin');
    expect(pricingCta.getAttribute('href')).toBe('/signin');
    expect(finalCta.getAttribute('href')).toBe('/signin');
  });

  it('contains no template content', () => {
    render(<Home />);

    expect(screen.queryByText(/create next app/i)).toBeNull();
    expect(screen.queryByText(/deploy now/i)).toBeNull();
    expect(screen.queryByText(/documentation/i)).toBeNull();
  });

  it('renders landing navbar with logo and signin', () => {
    render(<Home />);

    const logo = screen.getByRole('link', { name: /bidiq/i });

    expect(logo.getAttribute('href')).toBe('/');

    const signin = screen.getByTestId('landing-navbar-signin');

    expect(signin.getAttribute('href')).toBe('/signin');
  });

  it('shows pricing Rp25.000 for 5 credit', () => {
    render(<Home />);

    expect(screen.getByTestId('landing-pricing-card')).toHaveTextContent(/Rp25\.?000/i);
    expect(screen.getByTestId('landing-pricing-card')).toHaveTextContent(/5 credit/i);
  });
});
