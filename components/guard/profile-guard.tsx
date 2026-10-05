'use client';

import { usePathname, useRouter } from 'next/navigation';
import { useEffect, type ReactNode } from 'react';
import { useProfile } from '~/hooks/use-profile';

export const PROFILE_GUARD_WHITELIST = [
  '/dashboard/onboarding',
  '/dashboard/profile',
  '/dashboard/profile/upload',
] as const;

type Props = {
  children: ReactNode;
};

export const ProfileGuard = ({ children }: Props) => {
  const router = useRouter();
  const pathname = usePathname();
  const { profile, isLoading, error } = useProfile();

  const isWhitelisted = PROFILE_GUARD_WHITELIST.some(
    (route) => pathname === route || pathname.startsWith(`${route}/`)
  );
  const shouldRedirect = !isLoading && !error && profile === null && !isWhitelisted;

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
