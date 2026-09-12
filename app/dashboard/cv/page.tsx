'use client';

import { useCvList } from '~/hooks/use-cv-list';
import { Card, CardContent } from '~/components/ui/card';
import { Skeleton } from '~/components/ui/skeleton';
import { CTAButton } from '~/components/common/cta-button';
import { CvCard } from '~/components/common/cv-card';

const CvListPage = () => {
  const { cvs, error, isLoading, updateStatus } = useCvList();

  if (isLoading) {
    return (
      <>
        <div data-testid="cv-list-loading" className="space-y-4">
          <Skeleton className="h-8 w-32" />
          <Skeleton className="h-4 w-64" />
          <Skeleton className="h-24 w-full" />
        </div>
      </>
    );
  }

  if (error) {
    return (
      <>
        <h1 className="font-heading text-[32.5px] leading-[41.37px] font-bold tracking-tight">CV</h1>
        <p className="text-muted-foreground mt-2 text-sm">Daftar CV kamu.</p>
        <p className="text-destructive mt-6 text-sm">Gagal memuat daftar CV.</p>
      </>
    );
  }

  return (
    <>
      <div className="mb-8 flex justify-between">
        <div>
          <h1 className="font-heading text-[32.5px] leading-[41.37px] font-bold tracking-tight">CV</h1>
          <p className="text-muted-foreground mt-2 text-sm">Daftar CV kamu. Download ulang gratis kapan pun.</p>
        </div>

        <CTAButton />
      </div>

      {cvs.length === 0 ? (
        <Card>
          <CardContent className="py-12 text-center">
            <p className="text-muted-foreground text-sm">Belum ada CV. Buat CV pertama kamu.</p>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4">
          {cvs.map((cv) => (
            <CvCard key={cv.id} cv={cv} showStatusSelect onStatusChange={updateStatus} />
          ))}
        </div>
      )}
    </>
  );
};

export default CvListPage;
