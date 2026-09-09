'use client';

import Link from 'next/link';
import { useCvList } from '~/hooks/use-cv-list';
import { Badge } from '~/components/ui/badge';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '~/components/ui/card';
import { Skeleton } from '~/components/ui/skeleton';

const CvListPage = () => {
  const { cvs, error, isLoading } = useCvList();

  if (isLoading) {
    return (
      <div className="mx-auto w-full max-w-5xl px-6 py-8">
        <div data-testid="cv-list-loading" className="space-y-4">
          <Skeleton className="h-8 w-32" />
          <Skeleton className="h-4 w-64" />
          <Skeleton className="h-24 w-full" />
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="mx-auto w-full max-w-5xl px-6 py-8">
        <h1 className="text-2xl font-semibold tracking-tight">CV</h1>
        <p className="text-muted-foreground mt-2 text-sm">Daftar CV kamu.</p>
        <p className="text-destructive mt-6 text-sm">Gagal memuat daftar CV.</p>
      </div>
    );
  }

  return (
    <div className="mx-auto w-full max-w-5xl px-6 py-8">
      <div className="mb-8">
        <h1 className="text-2xl font-semibold tracking-tight">CV</h1>
        <p className="text-muted-foreground mt-2 text-sm">Daftar CV kamu. Download ulang gratis kapan pun.</p>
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
            <Card key={cv.id}>
              <CardHeader>
                <CardTitle className="flex items-center gap-3">
                  {cv.jobTitle}
                  <Badge variant={cv.status === 'generated' ? 'success' : 'secondary'}>{cv.status}</Badge>
                </CardTitle>

                <CardDescription>{cv.company}</CardDescription>
              </CardHeader>

              <CardContent className="flex items-center justify-between">
                <p className="text-muted-foreground text-xs">Download gratis — tidak memotong credit.</p>

                <Link
                  href={`/api/cv/${cv.id}/pdf`}
                  className="bg-primary text-primary-foreground inline-flex h-9 items-center justify-center gap-1.5 rounded-full px-4 text-[0.8rem] font-medium"
                >
                  Download PDF
                </Link>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
};

export default CvListPage;
