'use client';

import Link from 'next/link';
import { useCredit } from '~/hooks/use-credit';
import { useCvList } from '~/hooks/use-cv-list';
import { useProfile } from '~/hooks/use-profile';
import { Badge } from '~/components/ui/badge';
import { Card, CardContent } from '~/components/ui/card';
import { Skeleton } from '~/components/ui/skeleton';
import { CTAButton } from '~/components/common/cta-button';
import { CvCard } from '~/components/common/cv-card';

const DashboardPage = () => {
  const { balance, error: creditError, isLoading: creditLoading } = useCredit();
  const { profile, error: profileError, isLoading: profileLoading } = useProfile();
  const { cvs, error: cvError, isLoading: cvLoading } = useCvList({ limit: 3 });

  const isProfileIncomplete =
    !profileLoading && !profileError && (!profile?.fullName || (profile?.experience ?? []).length === 0);
  const isProfileComplete =
    !profileLoading && !profileError && !!profile?.fullName && (profile?.experience ?? []).length > 0;

  return (
    <>
      <div className="mb-8">
        <h1 className="font-heading text-[32.5px] leading-[41.37px] font-bold tracking-tight">Dashboard</h1>
        <p className="text-muted-foreground mt-2 text-sm">Buat CV tailored untuk tiap lowongan.</p>
      </div>

      <Card className="mb-6">
        <CardContent className="flex flex-wrap items-center justify-between gap-4 py-6">
          <div className="flex items-center gap-3">
            {creditLoading ? (
              <div data-testid="dashboard-loading" className="space-y-2">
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
              <>
                <Badge variant="secondary" data-testid="credit-balance">
                  {balance} credit
                </Badge>

                <Link
                  href="/dashboard/billing"
                  className="text-primary text-sm font-bold underline-offset-4 hover:underline"
                >
                  Topup
                </Link>
              </>
            )}
          </div>

          <CTAButton />
        </CardContent>
      </Card>

      {profileLoading ? (
        <div data-testid="dashboard-loading" className="mb-6 space-y-2">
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
        <Link
          href="/dashboard/profile"
          data-testid="profile-warning"
          className="text-muted-foreground mb-6 block text-sm underline-offset-4 hover:underline"
        >
          Lengkapi profil untuk hasil generate lebih baik.
        </Link>
      ) : null}

      {isProfileComplete ? (
        <Link
          href="/dashboard/profile"
          data-testid="profile-complete"
          className="focus-visible:ring-ring hover:bg-secondary mb-6 flex min-h-11 items-center justify-between gap-4 rounded-[14px] px-3 py-2 transition-colors focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:outline-none"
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
        <div data-testid="dashboard-loading" className="space-y-4">
          <Skeleton className="h-8 w-32" />
          <Skeleton className="h-4 w-64" />
          <Skeleton className="h-24 w-full" />
        </div>
      ) : cvError ? (
        <Card>
          <CardContent className="py-12 text-center">
            <p className="text-muted-foreground text-sm">
              Gagal memuat daftar CV.{' '}
              <Link href="/dashboard/cv" className="font-medium underline-offset-4 hover:underline">
                Lihat semua CV
              </Link>
            </p>
          </CardContent>
        </Card>
      ) : cvs.length === 0 ? (
        <Card data-testid="dashboard-empty">
          <CardContent className="py-12 text-center">
            <p className="text-muted-foreground text-sm">Belum ada CV. Buat CV tailored pertama kamu.</p>
          </CardContent>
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
