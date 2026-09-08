import { render } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

vi.mock('next-auth/react', () => ({
  signIn: vi.fn(),
}));

const SignInPage = (await import('./page')).default;

describe('SignInPage', () => {
  it('renders a heading', () => {
    const { getByRole } = render(<SignInPage />);

    expect(getByRole('heading', { level: 1 })).toBeDefined();
  });

  it('renders a Google sign-in button', () => {
    const { getAllByRole } = render(<SignInPage />);

    expect(getAllByRole('button', { name: /google/i }).length).toBeGreaterThanOrEqual(1);
  });

  it('renders a link back to home', () => {
    const { getAllByRole } = render(<SignInPage />);

    expect(getAllByRole('link', { name: /kembali/i }).length).toBeGreaterThanOrEqual(1);
  });
});
