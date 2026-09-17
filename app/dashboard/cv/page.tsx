'use client';

import { useCvList } from '~/hooks/use-cv-list';
import { Card, CardDescription, CardHeader, CardTitle } from '~/components/ui/card';
import { Skeleton } from '~/components/ui/skeleton';
import { CTAButton } from '~/components/common/cta-button';
import { CvCard } from '~/components/common/cv-card';
import { PaginationControls } from '~/components/common/pagination-controls';
import { OUT_OF_RANGE_MESSAGE, resolvePageState } from '~/utils/collection-page';

const CvListPage = () => {
  const { cvs, error, isLoading, isValidating, updateStatus, page, hasNext, goToPage } = useCvList();

  if (isLoading) {
    return (
      <>
        <div data-testid="cv-list-loading" className="flex flex-col gap-4">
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
        <div className="mb-8">
          <h1 className="text-3xl font-bold tracking-tight">CV</h1>

          <p className="text-muted-foreground mt-2 text-sm">Daftar CV kamu.</p>
        </div>

        <Card>
          <CardHeader>
            <CardTitle>Gagal memuat daftar CV</CardTitle>

            <CardDescription>Periksa koneksi kamu, lalu muat ulang halaman ini.</CardDescription>
          </CardHeader>
        </Card>
      </>
    );
  }

  const { isEmpty, isOutOfRange, showPagination } = resolvePageState(cvs.length, page);

  return (
    <>
      {/* `flex-wrap` is required: the CTA is full width below sm, and without
          wrapping it would push the row 50px past the viewport. */}
      <div className="mb-8 flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">CV</h1>

          <p className="text-muted-foreground mt-2 text-sm">Daftar CV kamu. Download ulang gratis kapan pun.</p>
        </div>

        <CTAButton />
      </div>

      {isEmpty ? (
        <Card>
          <CardHeader>
            <CardTitle>{isOutOfRange ? OUT_OF_RANGE_MESSAGE : 'Belum ada CV'}</CardTitle>

            <CardDescription>
              {isOutOfRange
                ? 'Kembali ke halaman sebelumnya.'
                : 'Pakai tombol Buat CV tailored di atas untuk generate yang pertama.'}
            </CardDescription>
          </CardHeader>
        </Card>
      ) : (
        <div data-testid="cv-list" aria-busy={isValidating} className="grid gap-4">
          {cvs.map((cv) => (
            <CvCard key={cv.id} cv={cv} showStatusSelect onStatusChange={updateStatus} />
          ))}
        </div>
      )}

      {showPagination ? (
        <PaginationControls
          label="Navigasi halaman CV"
          page={page}
          hasNext={hasNext}
          busy={isValidating}
          onPageChange={goToPage}
        />
      ) : null}
    </>
  );
};

export default CvListPage;
