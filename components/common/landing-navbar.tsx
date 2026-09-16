import Link from 'next/link';
import { Logo } from '~/components/common/logo';
import { buttonVariants } from '~/components/ui/button';
import { cn } from '~/utils/css';

export const LandingNavbar = () => {
  return (
    <header className="bg-background shadow-raised sticky top-0 z-30 border-b">
      <div className="mx-auto flex h-20 max-w-6xl items-center justify-between gap-6 px-9">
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
