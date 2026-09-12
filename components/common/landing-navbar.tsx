import Link from 'next/link';
import { buttonVariants } from '~/components/ui/button';
import { cn } from '~/utils/css';

export const LandingNavbar = () => {
  return (
    <header className="bg-background sticky top-0 z-30 border-b">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-6 px-4 md:px-6">
        <Link
          href="/"
          className="focus-visible:ring-ring flex shrink-0 items-baseline text-lg font-semibold tracking-tight focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:outline-none"
        >
          bidiq
          <div
            aria-hidden="true"
            className="bg-info-soft-foreground size-1.5 shrink animate-bounce rounded-full"
          />
        </Link>

        <Link
          href="/signin"
          data-testid="landing-navbar-signin"
          className={cn(buttonVariants({ variant: 'outline' }), 'min-h-11')}
        >
          Masuk
        </Link>
      </div>
    </header>
  );
};
