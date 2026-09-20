'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { signOut, useSession } from 'next-auth/react';
import { useCredit } from '~/hooks/use-credit';
import { Avatar, AvatarFallback, AvatarImage } from '~/components/ui/avatar';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '~/components/ui/dropdown-menu';
import { Logo } from '../common/logo';
import { cn } from '~/utils/css';

// DESIGN.md navigation: resting link is ink, hover is primary, and the current
// page is marked with primary text plus a 3px bottom rule. The rule is drawn as
// an inset shadow so the 44px tap target does not grow by the border width.
const NAV_LINK_CLASS = cn(
  'inline-flex h-11 items-center rounded-chip px-2 text-sm font-semibold text-foreground transition-colors',
  'hover:text-primary focus-visible:ring-ring focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:outline-none',
  'aria-[current=page]:text-primary'
);

export const Navbar = () => {
  const { data: session } = useSession();
  const { balance, isLoading } = useCredit();
  const pathname = usePathname();

  const user = session?.user as { name?: string; email?: string; image?: string } | undefined;
  const displayName = user?.name ?? user?.email ?? 'Akun';
  const initial = displayName.trim().charAt(0).toUpperCase() || 'A';
  const creditLabel = isLoading ? 'Memuat credit…' : `Sisa credit: ${balance} credit`;

  return (
    <header className="bg-background shadow-raised sticky top-0 z-30 border-b print:hidden">
      <div className="mx-auto flex h-18 max-w-6xl items-center justify-between gap-4 px-2 md:h-20 md:px-4">
        <Logo href="/dashboard" />

        <nav aria-label="Navigasi utama" className="flex items-center gap-1 sm:gap-2">
          <Link
            href="/dashboard/cv"
            aria-current={pathname === '/dashboard/cv' ? 'page' : undefined}
            className={NAV_LINK_CLASS}
          >
            Daftar CV
          </Link>

          <Link
            href="/dashboard/billing"
            aria-current={pathname === '/dashboard/billing' ? 'page' : undefined}
            className={NAV_LINK_CLASS}
          >
            Topup
          </Link>

          <DropdownMenu>
            <DropdownMenuTrigger
              aria-label={`${displayName} - menu akun`}
              className="focus-visible:ring-ring ml-1 inline-flex h-11 w-11 items-center justify-center rounded-full focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:outline-none"
            >
              <Avatar>
                {user?.image ? <AvatarImage src={user.image} alt={displayName} /> : null}
                <AvatarFallback>{initial}</AvatarFallback>
              </Avatar>
            </DropdownMenuTrigger>

            <DropdownMenuContent align="end" className="w-64">
              <DropdownMenuGroup>
                <DropdownMenuLabel className="text-foreground">
                  <div className="flex flex-col">
                    <span className="truncate text-sm font-medium">{displayName}</span>

                    {user?.email ? <span className="truncate text-xs">{user.email}</span> : null}
                  </div>
                </DropdownMenuLabel>
              </DropdownMenuGroup>

              <DropdownMenuSeparator />

              <DropdownMenuItem render={<Link href="/dashboard/billing" />}>
                <span className="flex w-full items-center justify-between gap-4">
                  <span>{creditLabel}</span>

                  <span className="text-muted-foreground text-xs">Topup</span>
                </span>
              </DropdownMenuItem>

              <DropdownMenuSeparator />

              <DropdownMenuItem render={<Link href="/dashboard/profile" />}>Profil</DropdownMenuItem>

              <DropdownMenuItem
                variant="destructive"
                onClick={() => {
                  void signOut({ callbackUrl: '/signin' });
                }}
              >
                Keluar
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </nav>
      </div>
    </header>
  );
};
