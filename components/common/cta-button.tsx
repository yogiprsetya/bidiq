'use client';

import Link from 'next/link';
import { buttonVariants } from '../ui/button';
import { useCredit } from '~/hooks/use-credit';

export const CTAButton = () => {
  const { balance, error, isLoading } = useCredit();

  const ctaHref = !isLoading && !error && balance <= 0 ? '/dashboard/billing' : '/dashboard/cv/new';

  return (
    <Link
      href={ctaHref}
      data-testid="dashboard-cta"
      className={buttonVariants({ size: 'lg', className: 'w-full sm:w-auto' })}
    >
      Buat CV tailored
    </Link>
  );
};
