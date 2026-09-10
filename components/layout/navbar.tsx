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

export const Navbar = () => {
  const pathname = usePathname();
  const { data: session } = useSession();
  const { balance, isLoading } = useCredit();

  const user = session?.user as { name?: string; email?: string; image?: string } | undefined;
  const displayName = user?.name ?? user?.email ?? 'Akun';
  const initial = displayName.trim().charAt(0).toUpperCase() || 'A';
  const isCvActive = pathname?.startsWith('/dashboard/cv') ?? false;
  const creditLabel = isLoading ? 'Memuat credit…' : `Sisa credit: ${balance} credit`;

  return (
    <header className="bg-background sticky top-0 z-30 border-b">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-6 px-4 md:px-6">
        <Link
          href="/dashboard"
          className="focus-visible:ring-ring flex shrink-0 items-baseline text-lg font-semibold tracking-tight focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:outline-none"
        >
          bidiq
          <div
            aria-hidden="true"
            className="bg-info-soft-foreground size-1.5 shrink animate-bounce rounded-full"
          />
        </Link>

        <nav aria-label="Navigasi utama" className="flex items-center gap-3">
          <Link
            href="/dashboard/cv"
            aria-current={isCvActive ? 'page' : undefined}
            className="text-foreground text-sm font-semibold"
          >
            Daftar CV
          </Link>

          {/* <Link
            href="/dashboard/billing"
            aria-label={isLoading ? 'Memuat credit' : `${creditLabel} – klik untuk top up`}
            aria-busy={isLoading}
            title={isLoading ? 'Memuat credit' : `${creditLabel} – klik untuk top up`}
            className={cn(
              'focus-visible:ring-ring flex h-8 shrink-0 items-center gap-1.5 rounded-full border px-3 text-xs font-medium tabular-nums transition-colors focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:outline-none',
              isLowCredit
                ? 'border-destructive/30 bg-destructive/10 text-destructive hover:bg-destructive/20'
                : 'border-border text-foreground hover:bg-muted'
            )}
          >
            <Wallet aria-hidden="true" className="size-3.5" />
            <span>{isLoading ? '…' : balance}</span>
          </Link> */}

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
