'use client';

import Link from 'next/link';
import { useCredit } from '~/hooks/use-credit';
import { useCvList } from '~/hooks/use-cv-list';
import { useProfile } from '~/hooks/use-profile';
import { Badge } from '~/components/ui/badge';
import { buttonVariants } from '~/components/ui/button';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '~/components/ui/card';
import { Skeleton } from '~/components/ui/skeleton';
import { CTAButton } from '~/components/common/cta-button';
import { CvCard } from '~/components/common/cv-card';

const DashboardPage = () => {
  const { balance, error: creditError, isLoading: creditLoading } = useCredit();
  const { profile, error: profileError, isLoading: profileLoading, isProfileComplete } = useProfile();
  const { cvs, error: cvError, isLoading: cvLoading } = useCvList({ limit: 3 });

  const isProfileIncomplete = !profileLoading && !profileError && !isProfileComplete;

  return (
    <>
      <div className="mb-8">
        <h1 className="text-3xl font-bold tracking-tight">Dashboard</h1>
        <p className="text-muted-foreground mt-2 text-sm">Buat CV tailored untuk tiap lowongan.</p>
      </div>

      <Card className="mb-6">
        {/* No `CardAction` here on purpose: it forces the header into a
            `grid-cols-[1fr_auto]`, so on a phone the title and description get
            squeezed into whatever the button leaves behind. The action lives in
            the footer instead, where it also gets the full width below sm. */}
        <CardHeader>
          <CardTitle>Credit</CardTitle>

          <CardDescription>1 generate = 1 credit. Download PDF gratis.</CardDescription>
        </CardHeader>

        <CardContent>
          {creditLoading ? (
            <div data-testid="dashboard-loading" className="flex flex-col gap-2">
              <Skeleton className="h-6 w-24" />
            </div>
          ) : creditError ? (
            <p className="text-sm">
              Gagal memuat credit.{' '}
              <Link
                href="/dashboard/billing"
                className="text-primary font-bold underline-offset-4 hover:underline"
              >
                Topup
              </Link>
            </p>
          ) : (
            <div className="flex flex-wrap items-center gap-4">
              <p data-testid="credit-balance" className="flex items-baseline gap-1.5">
                <span className="text-3xl font-bold tabular-nums">{balance}</span>

                <span className="text-muted-foreground text-sm">credit tersisa</span>
              </p>

              <Link
                href="/dashboard/billing"
                className={buttonVariants({ variant: 'outline', size: 'sm', className: 'min-h-11' })}
              >
                Topup credit
              </Link>
            </div>
          )}
        </CardContent>

        <CardFooter>
          <CTAButton />
        </CardFooter>
      </Card>

      {profileLoading ? (
        <div data-testid="dashboard-loading" className="mb-6 flex flex-col gap-2">
          <Skeleton className="h-4 w-64" />
        </div>
      ) : profileError ? (
        <p className="text-muted-foreground mb-6 text-sm">
          Gagal memuat profil.{' '}
          <Link href="/dashboard/profile" className="font-medium underline-offset-4 hover:underline">
            Lengkapi profil
          </Link>
        </p>
      ) : null}

      {!profileLoading && !profileError && isProfileIncomplete ? (
        <div
          data-testid="profile-warning-card"
          className="border-highlight bg-secondary/30 rounded-panel mb-6 flex flex-col gap-3 border p-4 sm:flex-row sm:items-center sm:justify-between"
        >
          <div>
            <p className="text-foreground text-sm font-medium">Profilmu belum lengkap</p>
            <p className="text-muted-foreground text-xs sm:text-sm">
              Lengkapi profil (atau cukup pengalaman / pendidikan / skill) agar CV yang dibuat lebih presisi dan
              maksimal.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Link
              href="/dashboard/onboarding"
              data-testid="profile-warning-onboarding-link"
              className={buttonVariants({ variant: 'default', size: 'sm' })}
            >
              Mulai Onboarding
            </Link>
            <Link
              href="/dashboard/profile/upload"
              data-testid="profile-warning"
              className={buttonVariants({ variant: 'outline', size: 'sm' })}
            >
              Upload CV
            </Link>
          </div>
        </div>
      ) : null}

      {isProfileComplete ? (
        <Link
          href="/dashboard/profile"
          data-testid="profile-complete"
          className="focus-visible:ring-ring hover:bg-secondary hover:border-highlight rounded-panel mb-6 flex min-h-11 items-center justify-between gap-4 border border-transparent px-4 py-3 transition-colors focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:outline-none"
        >
          <span className="flex flex-col">
            <span className="text-sm font-medium">{profile?.fullName}</span>

            {profile?.headline ? <span className="text-muted-foreground text-xs">{profile.headline}</span> : null}
          </span>

          <span className="text-muted-foreground flex items-center gap-3 text-xs">
            <span>
              {profile?.experience?.length ?? 0} pengalaman · {profile?.skills?.length ?? 0} skill
            </span>

            <Badge variant="success">Profil lengkap</Badge>
          </span>
        </Link>
      ) : null}

      {cvLoading ? (
        <div data-testid="dashboard-loading" className="flex flex-col gap-4">
          <Skeleton className="h-8 w-32" />
          <Skeleton className="h-4 w-64" />
          <Skeleton className="h-24 w-full" />
        </div>
      ) : cvError ? (
        <Card>
          <CardHeader>
            <CardTitle>Gagal memuat daftar CV</CardTitle>

            <CardDescription>Periksa koneksi kamu, lalu buka halaman CV untuk mencoba lagi.</CardDescription>
          </CardHeader>

          <CardContent>
            <Link href="/dashboard/cv" className="text-primary font-bold underline-offset-4 hover:underline">
              Lihat semua CV
            </Link>
          </CardContent>
        </Card>
      ) : cvs.length === 0 ? (
        <Card data-testid="dashboard-empty">
          <CardHeader>
            <CardTitle>Belum ada CV</CardTitle>

            <CardDescription>Pakai tombol Buat CV tailored di atas untuk generate yang pertama.</CardDescription>
          </CardHeader>
        </Card>
      ) : (
        <div data-testid="dashboard-recent" className="grid gap-4">
          {cvs.map((cv) => (
            <CvCard key={cv.id} cv={cv} />
          ))}
        </div>
      )}
    </>
  );
};

export default DashboardPage;
