import { beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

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

  it('renders decorative job link input', () => {
    render(<LandingHero />);

    const input = screen.getByRole('textbox', { name: /link lowongan/i });

    expect(input).toBeDefined();
  });

  it('accepts typing in the decorative input', async () => {
    const user = userEvent.setup();

    render(<LandingHero />);

    const input = screen.getByRole('textbox', { name: /link lowongan/i });

    await user.type(input, 'https://jobs.example.com/1');

    expect(input).toHaveValue('https://jobs.example.com/1');
  });

  it('renders CTA linking to /signin regardless of input value', async () => {
    const user = userEvent.setup();

    render(<LandingHero />);

    const input = screen.getByRole('textbox', { name: /link lowongan/i });

    await user.type(input, 'https://jobs.example.com/1');

    const cta = screen.getByTestId('landing-hero-cta');

    expect(cta.getAttribute('href')).toBe('/signin');
    expect(cta).toHaveTextContent(/buat cv tailored/i);
  });
});
