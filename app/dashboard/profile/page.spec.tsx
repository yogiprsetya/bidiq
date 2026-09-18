import { beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, render, screen } from '@testing-library/react';

// The page shell is this spec's subject; the form has its own spec, and mocking
// it keeps SWR out of the render.
vi.mock('~/components/common/profile-form', () => ({
  ProfileForm: () => <div data-testid="profile-form" />,
}));

const ProfilePage = (await import('./page')).default;

describe('ProfilePage', () => {
  beforeEach(() => {
    cleanup();
  });

  it('renders the heading and the profile form', () => {
    render(<ProfilePage />);

    expect(screen.getByRole('heading', { name: /profil/i })).toBeDefined();
    expect(screen.getByTestId('profile-form')).toBeDefined();
  });

  it('links to the CV upload route', () => {
    render(<ProfilePage />);

    const link = screen.getByTestId('profile-upload-link');

    expect(link.getAttribute('href')).toBe('/dashboard/profile/upload');
    expect(link).toHaveTextContent(/upload cv/i);
  });
});
