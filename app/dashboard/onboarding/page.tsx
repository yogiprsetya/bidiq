'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect } from 'react';
import { FileUp, PenLine, ArrowRight } from 'lucide-react';
import { useProfile } from '~/hooks/use-profile';
import { buttonVariants } from '~/components/ui/button';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '~/components/ui/card';
import { Skeleton } from '~/components/ui/skeleton';
import { Badge } from '~/components/ui/badge';
import { markOnboardingSkipped } from '~/components/guard/profile-guard';

const OnboardingPage = () => {
  const router = useRouter();
  const { profile, isLoading, isProfileComplete } = useProfile();

  useEffect(() => {
    if (!isLoading && profile && isProfileComplete) {
      router.replace('/dashboard');
    }
  }, [isLoading, profile, isProfileComplete, router]);

  if (isLoading) {
    return (
      <div className="mx-auto flex max-w-4xl flex-col items-center gap-8 py-6">
        <div className="flex flex-col items-center gap-3 text-center">
          <Skeleton className="h-9 w-64 rounded-lg" />
          <Skeleton className="h-5 w-80 max-w-full rounded-md" />
        </div>
        <div className="grid w-full grid-cols-1 gap-6 md:grid-cols-2">
          <Skeleton className="rounded-panel h-72 w-full" />
          <Skeleton className="rounded-panel h-72 w-full" />
        </div>
      </div>
    );
  }

  if (profile && isProfileComplete) {
    return null;
  }

  return (
    <div className="mx-auto flex max-w-4xl flex-col items-center gap-8 py-4 sm:py-6">
      <div className="flex flex-col items-center gap-2 text-center">
        <Badge variant="secondary" className="mb-2">
          Langkah Awal
        </Badge>

        <h1 className="text-3xl font-bold tracking-tight md:text-4xl">Mulai Buat Profil Pertamamu</h1>

        <p className="text-muted-foreground max-w-lg text-base">
          Pilih cara termudah untuk menyiapkan data profilmu. Kami akan menggunakannya untuk membuat CV yang
          dipersonalisasi.
        </p>
      </div>

      <div className="grid w-full grid-cols-1 gap-6 md:grid-cols-2">
        {/* Opsi 1: Unggah CV (Highlighted / Rekomendasi) */}
        <Card className="border-highlight bg-premium-surface hover:shadow-floating relative border-[3px] transition-shadow">
          <Badge className="absolute top-0 left-1/2 -translate-x-1/2">Paling Cepat (AI)</Badge>
          <CardHeader>
            <div className="bg-primary/10 text-primary mb-2 flex size-12 items-center justify-center rounded-2xl">
              <FileUp className="size-6" />
            </div>
            <CardTitle className="text-xl">Unggah CV yang Ada</CardTitle>
            <CardDescription className="text-sm">
              Ekstraksi otomatis pengalaman, pendidikan, dan keahlian dari file PDF CV lamamu menggunakan AI.
            </CardDescription>
          </CardHeader>
          <CardContent className="flex-1">
            <ul className="text-muted-foreground flex flex-col gap-2 text-sm">
              <li className="flex items-center gap-2">
                <span aria-hidden="true" className="bg-primary size-1.5 rounded-full" />
                Format PDF hingga 5MB
              </li>
              <li className="flex items-center gap-2">
                <span aria-hidden="true" className="bg-primary size-1.5 rounded-full" />
                Bisa ditinjau dan diedit sebelum disimpan
              </li>
            </ul>
          </CardContent>
          <CardFooter>
            <Link
              href="/dashboard/profile/upload"
              data-testid="onboarding-upload-link"
              className={buttonVariants({ variant: 'default', size: 'lg', className: 'w-full' })}
            >
              Unggah CV Sekarang
            </Link>
          </CardFooter>
        </Card>

        {/* Opsi 2: Isi Manual */}
        <Card className="hover:border-highlight hover:shadow-floating flex flex-col justify-between transition-shadow">
          <CardHeader>
            <div className="bg-secondary text-foreground mb-2 flex size-12 items-center justify-center rounded-2xl">
              <PenLine className="size-6" />
            </div>
            <CardTitle className="text-xl">Isi Manual</CardTitle>
            <CardDescription className="text-sm">
              Mulai dari data esensial seperti nama, kontak, dan keahlian. Detail lain bisa dilengkapi nanti.
            </CardDescription>
          </CardHeader>
          <CardContent className="flex-1">
            <ul className="text-muted-foreground flex flex-col gap-2 text-sm">
              <li className="flex items-center gap-2">
                <span aria-hidden="true" className="bg-muted-foreground size-1.5 rounded-full" />
                Cocok untuk fresh graduate / tanpa CV lama
              </li>
              <li className="flex items-center gap-2">
                <span aria-hidden="true" className="bg-muted-foreground size-1.5 rounded-full" />
                Hanya butuh beberapa menit
              </li>
            </ul>
          </CardContent>
          <CardFooter>
            <Link
              href="/dashboard/profile"
              data-testid="onboarding-manual-link"
              className={buttonVariants({ variant: 'outline', size: 'lg', className: 'w-full' })}
            >
              Isi Data Sendiri
            </Link>
          </CardFooter>
        </Card>
      </div>

      {/* Opsi 3: Lewati Dulu */}
      <div className="flex flex-col items-center gap-2 pt-2">
        <Link
          href="/dashboard"
          data-testid="onboarding-skip-link"
          onClick={markOnboardingSkipped}
          className="text-muted-foreground hover:text-foreground inline-flex items-center gap-1.5 text-sm font-medium transition-colors"
        >
          <span>Lewati dulu dan jelajahi dashboard</span>
          <ArrowRight className="size-4" />
        </Link>
      </div>
    </div>
  );
};

export default OnboardingPage;
