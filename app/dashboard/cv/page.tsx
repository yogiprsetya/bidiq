'use client';

import { useCvList } from '~/hooks/use-cv-list';
import { Button } from '~/components/ui/button';
import { Card, CardContent } from '~/components/ui/card';
import { Skeleton } from '~/components/ui/skeleton';
import { CTAButton } from '~/components/common/cta-button';
import { CvCard } from '~/components/common/cv-card';

const CvListPage = () => {
  const { cvs, error, isLoading, isValidating, updateStatus, page, hasNext, goToPage } = useCvList();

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
        <h1 className="text-3xl font-bold tracking-tight">CV</h1>
        <p className="text-muted-foreground mt-2 text-sm">Daftar CV kamu.</p>
        <p className="text-destructive mt-6 text-sm">Gagal memuat daftar CV.</p>
      </>
    );
  }

  const isEmpty = cvs.length === 0;
  // An empty later page means the URL points past the last page: the "no CVs
  // yet" copy would be wrong, and hiding the controls would strand the user.
  const isOutOfRange = isEmpty && page > 1;
  const showPagination = !isEmpty || isOutOfRange;

  return (
    <>
      <div className="mb-8 flex justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">CV</h1>
          <p className="text-muted-foreground mt-2 text-sm">Daftar CV kamu. Download ulang gratis kapan pun.</p>
        </div>

        <CTAButton />
      </div>

      {isEmpty ? (
        <Card>
          <CardContent className="py-12 text-center">
            <p className="text-muted-foreground text-sm">
              {isOutOfRange ? 'Halaman ini kosong.' : 'Belum ada CV. Buat CV pertama kamu.'}
            </p>
          </CardContent>
        </Card>
      ) : (
        <div data-testid="cv-list" aria-busy={isValidating} className="grid gap-4">
          {cvs.map((cv) => (
            <CvCard key={cv.id} cv={cv} showStatusSelect onStatusChange={updateStatus} />
          ))}
        </div>
      )}

      {showPagination ? (
        <nav aria-label="Navigasi halaman CV" className="mt-6 flex items-center justify-between gap-4">
          <Button
            variant="outline"
            className="min-h-11"
            disabled={page === 1 || isValidating}
            onClick={() => goToPage(page - 1)}
          >
            Sebelumnya
          </Button>

          <p aria-live="polite" className="text-muted-foreground text-sm">
            Halaman {page}
          </p>

          <Button
            variant="outline"
            className="min-h-11"
            disabled={!hasNext || isValidating}
            onClick={() => goToPage(page + 1)}
          >
            Berikutnya
          </Button>
        </nav>
      ) : null}
    </>
  );
};

export default CvListPage;
