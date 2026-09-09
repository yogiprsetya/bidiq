'use client';

import Link from 'next/link';
import { useCvList } from '~/hooks/use-cv-list';
import { Badge } from '~/components/ui/badge';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '~/components/ui/card';
import { Skeleton } from '~/components/ui/skeleton';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '~/components/ui/select';
import { cvStatusEnum, type CvStatus } from '~/schema';

const STATUS_OPTIONS: CvStatus[] = cvStatusEnum.options.filter((status) => status !== 'generated');

const CONTAINER_CLASS = 'mx-auto w-full max-w-5xl px-6 py-8';

const STATUS_BADGE_VARIANT: Record<CvStatus, 'secondary' | 'info' | 'default' | 'destructive' | 'outline'> = {
  draft: 'secondary',
  generated: 'secondary',
  applied: 'info',
  interview: 'default',
  reject: 'destructive',
  ghosting: 'outline',
};

const CvListPage = () => {
  const { cvs, error, isLoading, updateStatus } = useCvList();

  if (isLoading) {
    return (
      <div className={CONTAINER_CLASS}>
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
      <div className={CONTAINER_CLASS}>
        <h1 className="text-2xl font-semibold tracking-tight">CV</h1>
        <p className="text-muted-foreground mt-2 text-sm">Daftar CV kamu.</p>
        <p className="text-destructive mt-6 text-sm">Gagal memuat daftar CV.</p>
      </div>
    );
  }

  return (
    <div className={CONTAINER_CLASS}>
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
                  <Badge
                    variant={STATUS_BADGE_VARIANT[cv.status as CvStatus] ?? 'secondary'}
                    data-testid={`cv-status-badge-${cv.id}`}
                  >
                    {cv.status}
                  </Badge>
                </CardTitle>

                <CardDescription>{cv.company}</CardDescription>
              </CardHeader>

              <CardContent className="flex items-center justify-between">
                <p className="text-muted-foreground text-xs">Download gratis — tidak memotong credit.</p>

                <div className="flex items-center gap-3">
                  <Select
                    value={cv.status}
                    onValueChange={(status) => {
                      if (status !== null) updateStatus(cv.id, status as CvStatus);
                    }}
                  >
                    <SelectTrigger aria-label={`Ubah status ${cv.jobTitle}`} className="w-36">
                      <SelectValue />
                    </SelectTrigger>

                    <SelectContent>
                      {STATUS_OPTIONS.map((status) => (
                        <SelectItem key={status} value={status}>
                          {status}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>

                  <Link
                    href={`/api/cv/${cv.id}/pdf`}
                    className="bg-primary text-primary-foreground inline-flex h-9 items-center justify-center gap-1.5 rounded-full px-4 text-[0.8rem] font-medium"
                  >
                    Download PDF
                  </Link>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
};

export default CvListPage;
