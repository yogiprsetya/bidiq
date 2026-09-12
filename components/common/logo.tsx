import Link from 'next/link';

export const Logo = () => (
  <Link
    href="/dashboard"
    className="focus-visible:ring-ring flex shrink-0 items-baseline text-lg font-semibold tracking-tight focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:outline-none"
  >
    bidiq
    <div aria-hidden="true" className="bg-info-soft-foreground size-1.5 shrink animate-bounce rounded-full" />
  </Link>
);
