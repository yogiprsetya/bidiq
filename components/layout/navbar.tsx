'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { signOut, useSession } from 'next-auth/react';
import { Wallet } from 'lucide-react';
import { useCredit } from '~/hooks/use-credit';
import { Avatar, AvatarFallback, AvatarImage } from '~/components/ui/avatar';
import { buttonVariants } from '~/components/ui/button';
import { cn } from '~/utils/css';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '~/components/ui/dropdown-menu';

const navLinkClass = (active: boolean) =>
  cn(
    buttonVariants({ variant: 'ghost', size: 'sm' }),
    'font-semibold',
    active ? 'bg-muted text-foreground' : 'text-muted-foreground'
  );

export const Navbar = () => {
  const pathname = usePathname();
  const { data: session } = useSession();
  const { balance, isLoading } = useCredit();

  const user = session?.user as { name?: string; email?: string; image?: string } | undefined;
  const displayName = user?.name ?? user?.email ?? 'Akun';
  const initial = displayName.trim().charAt(0).toUpperCase() || 'A';

  const isCvActive = pathname?.startsWith('/dashboard/cv') ?? false;
  const isLowCredit = !isLoading && balance <= 2;

  const creditLabel = isLoading ? 'Memuat credit…' : `Sisa credit: ${balance} credit`;

  return (
    <header className="bg-background sticky top-0 z-30 border-b">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-6 px-4 md:px-6">
        <Link
          href="/dashboard"
          className="focus-visible:ring-ring shrink-0 text-lg font-semibold tracking-tight focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:outline-none"
        >
          bidiq
          <span aria-hidden="true" className="text-[#00B2FF]">
            .
          </span>
        </Link>

        <nav aria-label="Navigasi utama" className="flex items-center">
          <Link
            href="/dashboard/cv"
            aria-current={isCvActive ? 'page' : undefined}
            className={navLinkClass(isCvActive)}
          >
            Daftar CV
          </Link>

          {/* <Link
            href="/dashboard/billing"
            aria-current={isBillingActive ? 'page' : undefined}
            className={navLinkClass(isBillingActive)}
          >
            Topup
          </Link> */}

          <Link
            href="/dashboard/billing"
            aria-label={isLoading ? 'Memuat credit' : `${creditLabel} – klik untuk top up`}
            aria-busy={isLoading}
            title={isLoading ? 'Memuat credit' : `${creditLabel} – klik untuk top up`}
            className={cn(
              'focus-visible:ring-ring inline-flex h-8 shrink-0 items-center gap-1.5 rounded-full border px-3 text-xs font-medium tabular-nums transition-colors focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:outline-none',
              isLowCredit
                ? 'border-destructive/30 bg-destructive/10 text-destructive hover:bg-destructive/20'
                : 'border-border text-foreground hover:bg-muted'
            )}
          >
            <Wallet aria-hidden="true" className="size-3.5" />
            <span>{isLoading ? '…' : balance}</span>
          </Link>

          <DropdownMenu>
            <DropdownMenuTrigger
              aria-label={`${displayName} – menu akun`}
              className="focus-visible:ring-ring inline-flex h-11 w-11 items-center justify-center rounded-full focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:outline-none"
            >
              <Avatar>
                {user?.image ? <AvatarImage src={user.image} alt={displayName} /> : null}
                <AvatarFallback>{initial}</AvatarFallback>
              </Avatar>
            </DropdownMenuTrigger>

            <DropdownMenuContent align="end" className="w-64">
              <DropdownMenuGroup>
                <DropdownMenuLabel className="font-normal">
                  <div className="flex flex-col gap-1">
                    <span className="truncate text-sm font-medium">{displayName}</span>

                    {user?.email ? (
                      <span className="text-muted-foreground truncate text-xs">{user.email}</span>
                    ) : null}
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
