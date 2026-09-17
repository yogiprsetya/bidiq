import Link from 'next/link';
import { BRAND } from '~/app/brand';
import { cn } from '~/utils/css';

type LogoProps = {
  href?: string;
  variant?: 'default' | 'inverse';
  className?: string;
};

export const Logo = ({ href, variant = 'default', className }: LogoProps) => {
  const mark = (
    <img
      src={variant === 'inverse' ? BRAND.assets.wordmarkWhite : BRAND.assets.wordmark}
      alt={BRAND.name}
      width={423}
      height={189}
      loading="eager"
      fetchPriority="high"
      decoding="async"
      className={cn('h-8 w-auto', className)}
    />
  );

  if (!href) {
    return mark;
  }

  return (
    <Link
      href={href}
      // DESIGN.md touch targets: the wordmark renders 32px tall, so the link
      // pins a 44px minimum and keeps the mark centred inside it.
      className="focus-visible:ring-ring flex min-h-11 shrink-0 items-center focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:outline-none"
    >
      {mark}
    </Link>
  );
};
