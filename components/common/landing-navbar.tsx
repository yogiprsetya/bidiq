import Link from 'next/link';
import { buttonVariants } from '~/components/ui/button';
import { cn } from '~/utils/css';

export const LandingNavbar = () => {
  return (
    <header className="bg-background shadow-raised sticky top-0 z-30 border-b">
      <div className="mx-auto flex h-[90px] max-w-6xl items-center justify-between gap-6 px-9">
        <Link
          href="/"
          className="focus-visible:ring-ring font-heading flex shrink-0 items-baseline text-lg font-bold tracking-tight focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:outline-none"
        >
          bidiq
          <div aria-hidden="true" className="bg-primary size-1.5 shrink animate-bounce rounded-full" />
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
