import { beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, render, screen } from '@testing-library/react';

const { LandingSteps } = await import('./landing-steps');

describe('LandingSteps', () => {
  beforeEach(() => {
    cleanup();
    vi.resetAllMocks();
  });

  it('renders section heading', () => {
    render(<LandingSteps />);

    expect(screen.getByRole('heading', { level: 2 })).toHaveTextContent(/3 langkah/i);
  });

  it('renders all three steps', () => {
    render(<LandingSteps />);

    expect(screen.getByTestId('landing-step-1')).toHaveTextContent(/isi profil sekali/i);
    expect(screen.getByTestId('landing-step-2')).toHaveTextContent(/tempel lowongan/i);
    expect(screen.getByTestId('landing-step-3')).toHaveTextContent(/download pdf gratis/i);
  });
});
