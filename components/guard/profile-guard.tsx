'use client';

import { usePathname, useRouter } from 'next/navigation';
import { useEffect, type ReactNode } from 'react';
import { useProfile } from '~/hooks/use-profile';

export const PROFILE_GUARD_WHITELIST = [
  '/dashboard/onboarding',
  '/dashboard/profile',
  '/dashboard/profile/upload',
] as const;

export const ONBOARDING_SKIP_KEY = 'bidiq-onboarding-skipped';

export const hasSkippedOnboarding = () => {
  try {
    if (typeof window === 'undefined') return false;

    return window.sessionStorage.getItem(ONBOARDING_SKIP_KEY) === '1';
  } catch {
    return false;
  }
};

export const markOnboardingSkipped = () => {
  try {
    window.sessionStorage.setItem(ONBOARDING_SKIP_KEY, '1');
  } catch {
    // ignore storage errors (private mode, etc.)
  }
};

type Props = {
  children: ReactNode;
};

export const ProfileGuard = ({ children }: Props) => {
  const router = useRouter();
  const pathname = usePathname() ?? '';
  const { profile, isLoading, error } = useProfile();

  const isWhitelisted = PROFILE_GUARD_WHITELIST.some(
    (route) => pathname === route || pathname.startsWith(`${route}/`)
  );
  const hasSkipped = hasSkippedOnboarding();
  const shouldRedirect = !isLoading && !error && profile === null && !isWhitelisted && !hasSkipped;

  useEffect(() => {
    if (shouldRedirect) {
      router.replace('/dashboard/onboarding');
    }
  }, [shouldRedirect, router]);

  if (shouldRedirect) {
    return null;
  }

  return <>{children}</>;
};
