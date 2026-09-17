import Link from 'next/link';
import { Logo } from '~/components/common/logo';
import { buttonVariants } from '~/components/ui/button';
import { cn } from '~/utils/css';

export const LandingNavbar = () => {
  return (
    // DESIGN.md sets the header at 90px; mobile keeps 80px so the sticky bar
    // does not eat a phone viewport.
    <header className="bg-background shadow-raised sticky top-0 z-30 border-b">
      <div className="mx-auto flex h-20 max-w-6xl items-center justify-between gap-6 px-4 md:h-22.5 md:px-9">
        <Logo href="/" />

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
