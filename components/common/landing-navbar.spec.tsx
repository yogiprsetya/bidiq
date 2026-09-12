import { beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, render, screen } from '@testing-library/react';

const { LandingNavbar } = await import('./landing-navbar');

describe('LandingNavbar', () => {
  beforeEach(() => {
    cleanup();
    vi.resetAllMocks();
  });

  it('renders logo linking to home', () => {
    render(<LandingNavbar />);

    const logo = screen.getByRole('link', { name: /bidiq/i });

    expect(logo.getAttribute('href')).toBe('/');
  });

  it('renders signin link to /signin', () => {
    render(<LandingNavbar />);

    const signin = screen.getByTestId('landing-navbar-signin');

    expect(signin.getAttribute('href')).toBe('/signin');
    expect(signin).toHaveTextContent(/masuk/i);
  });

  it('renders only two nav items', () => {
    render(<LandingNavbar />);

    const links = screen.getAllByRole('link');

    expect(links).toHaveLength(2);
  });
});
