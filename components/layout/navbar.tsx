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
import { buttonVariants } from '../ui/button';
import { cn } from '~/utils/css';

export const Navbar = () => {
  const { data: session } = useSession();
  const { balance, isLoading } = useCredit();
  const pathname = usePathname();

  const user = session?.user as { name?: string; email?: string; image?: string } | undefined;
  const displayName = user?.name ?? user?.email ?? 'Akun';
  const initial = displayName.trim().charAt(0).toUpperCase() || 'A';
  const creditLabel = isLoading ? 'Memuat credit…' : `Sisa credit: ${balance} credit`;

  return (
    <header className="bg-background shadow-raised sticky top-0 z-30 border-b">
      <div className="mx-auto flex h-20 max-w-6xl items-center justify-between gap-6 px-9">
        <Logo href="/dashboard" />

        <nav aria-label="Navigasi utama" className="flex items-center gap-4">
          <Link
            href="/dashboard/cv"
            aria-current={pathname === '/dashboard/cv' ? 'page' : undefined}
            className={cn(buttonVariants({ variant: 'link', size: 'sm' }), 'text-foreground font-semibold')}
          >
            Daftar CV
          </Link>

          <Link
            href="/dashboard/billing"
            aria-current={pathname === '/dashboard/billing' ? 'page' : undefined}
            className={cn(buttonVariants({ variant: 'link', size: 'sm' }), 'text-foreground font-semibold')}
          >
            Topup
          </Link>

          <DropdownMenu>
            <DropdownMenuTrigger
              aria-label={`${displayName} - menu akun`}
              className="focus-visible:ring-ring inline-flex h-11 w-11 items-center justify-center rounded-full focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:outline-none"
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
