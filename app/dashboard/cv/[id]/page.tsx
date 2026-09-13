'use client';

import Link from 'next/link';
import { useParams } from 'next/navigation';
import { useState } from 'react';
import { ArrowLeft, Briefcase, Building2, Coins, ExternalLink, FileDown, FileText, RefreshCw } from 'lucide-react';
import { generateCv, saveCvContent, useCv } from '~/hooks/use-cv';
import { useCredit } from '~/hooks/use-credit';
import { CvEditor } from '~/components/common/cv-editor';
import { STATUS_BADGE_VARIANT } from '~/components/common/cv-card';
import { Badge } from '~/components/ui/badge';
import { Button, buttonVariants } from '~/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '~/components/ui/card';
import { Skeleton } from '~/components/ui/skeleton';
import type { CvGeneratedContentParsed, CvStatus } from '~/schema';
import { toast } from '~/components/ui/toast';
import { cn } from '~/utils/css';

const CvDetailPage = () => {
  const params = useParams<{ id: string }>();
  const id = typeof params?.id === 'string' ? params.id : '';
  const { cv, error, isLoading, mutate } = useCv(id);
  const { balance, isLoading: creditLoading } = useCredit();
  const [isGenerating, setIsGenerating] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  if (isLoading) {
    return (
      <div
        data-testid="cv-detail-loading"
        aria-label="Memuat detail CV"
        className="mx-auto w-full max-w-4xl space-y-6"
      >
        <Skeleton className="h-9 w-40" />
        <Skeleton className="h-9 w-2/3" />
        <Skeleton className="h-5 w-1/3" />
        <Skeleton className="h-56 w-full rounded-4xl" />
        <Skeleton className="h-64 w-full rounded-4xl" />
      </div>
    );
  }

  if (error || !cv) {
    return (
      <div className="mx-auto w-full max-w-4xl space-y-6">
        <Link
          href="/dashboard/cv"
          className={buttonVariants({ variant: 'ghost', size: 'sm', className: 'w-fit' })}
        >
          <ArrowLeft aria-hidden="true" />
          Kembali ke daftar
        </Link>

        <h1 className="text-3xl font-bold tracking-tight">Detail CV</h1>

        <Card>
          <CardContent className="space-y-4 py-12 text-center">
            <p className="text-destructive text-sm font-medium">Gagal memuat CV.</p>
            <p className="text-muted-foreground text-sm">Periksa koneksi kamu lalu coba muat ulang.</p>

            <Button type="button" variant="outline" size="sm" className="min-h-11" onClick={() => mutate()}>
              Coba lagi
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  const handleGenerate = async () => {
    if (!creditLoading && balance < 1) {
      toast.add({ title: 'Credit habis - topup dulu sebelum generate.', type: 'error' });
      return;
    }

    setIsGenerating(true);

    try {
      const result = await generateCv(cv.id);

      if (!result.success) {
        toast.add({ title: result.error, type: 'error' });
        return;
      }

      toast.add({ title: 'Berhasil generate', type: 'success', timeout: 5000 });
      await mutate();
    } catch (err) {
      toast.add({ title: err instanceof Error ? err.message : 'Gagal generate CV', type: 'error' });
    } finally {
      setIsGenerating(false);
    }
  };

  const handleSave = async (content: CvGeneratedContentParsed) => {
    setIsSaving(true);

    try {
      const result = await saveCvContent(cv.id, content);

      if (!result.success) {
        toast.add({ title: result.error, type: 'error' });

        return;
      }

      toast.add({ title: 'Perubahan tersimpan', type: 'success' });
      await mutate();
    } catch (err) {
      toast.add({ title: err instanceof Error ? err.message : 'Gagal menyimpan CV', type: 'error' });
    } finally {
      setIsSaving(false);
    }
  };

  const hasResult = Boolean(cv.generatedContent);
  const statusVariant = STATUS_BADGE_VARIANT[cv.status as CvStatus] ?? 'secondary';

  return (
    <div className="mx-auto w-full max-w-4xl space-y-6">
      <Link href="/dashboard/cv" className={buttonVariants({ variant: 'ghost', size: 'sm', className: 'w-fit' })}>
        <ArrowLeft aria-hidden="true" />
        Kembali ke daftar
      </Link>

      <div className="flex justify-between">
        <div className="grow-0">
          <div className="mb-4 flex flex-wrap items-center gap-2">
            <Badge variant={statusVariant} className="capitalize">
              {cv.status}
            </Badge>

            <span
              data-testid="credit-balance"
              className="bg-secondary text-secondary-foreground inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold"
            >
              <Coins className="size-3" aria-hidden="true" />
              {creditLoading ? 'Memuat credit...' : `${balance} credit tersisa`}
            </span>
          </div>

          <h1 className="text-3xl font-bold tracking-tight text-balance">{cv.jobTitle}</h1>

          <p className="text-muted-foreground mt-2 flex items-center gap-1.5 text-sm">
            <Building2 className="size-4 shrink-0" aria-hidden="true" />
            {cv.company}
          </p>
        </div>

        <div className="">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
            <Button
              type="button"
              disabled={isGenerating}
              onClick={handleGenerate}
              aria-busy={isGenerating}
              className="min-h-11 w-full sm:w-auto"
            >
              <RefreshCw className={cn('size-4', isGenerating && 'animate-spin')} aria-hidden="true" />
              {isGenerating ? 'Menyusun CV...' : hasResult ? 'Generate ulang' : 'Generate CV'}
            </Button>

            {hasResult ? (
              <Link
                href={`/api/cv/${cv.id}/pdf`}
                className={buttonVariants({ variant: 'outline', size: 'sm', className: 'min-h-11' })}
              >
                <FileDown aria-hidden="true" />
                Download PDF
              </Link>
            ) : null}
          </div>
        </div>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Briefcase className="size-5 shrink-0" aria-hidden="true" />
            Lowongan dituju
          </CardTitle>

          <CardDescription>Generate memakai 1 credit. Generate ulang memakai 1 credit lagi.</CardDescription>
        </CardHeader>

        <CardContent className="space-y-4">
          <p className="text-sm leading-relaxed whitespace-pre-line">{cv.jobRequirement}</p>

          {cv.jobLink ? (
            <Link
              href={cv.jobLink}
              target="_blank"
              rel="noopener noreferrer"
              className={buttonVariants({ variant: 'outline', size: 'sm', className: 'w-fit' })}
            >
              <ExternalLink aria-hidden="true" />
              Lihat lowongan
            </Link>
          ) : null}
        </CardContent>
      </Card>

      {hasResult ? (
        <CvEditor
          value={cv.generatedContent as CvGeneratedContentParsed}
          onSave={handleSave}
          isSaving={isSaving}
        />
      ) : (
        <Card>
          <CardContent className="flex flex-col items-center gap-3 py-12 text-center">
            <span className="bg-secondary text-secondary-foreground rounded-full p-3">
              <FileText className="size-6" aria-hidden="true" />
            </span>

            <p className="font-semibold">Belum ada hasil generate</p>

            <p className="text-muted-foreground max-w-md text-sm">
              Klik Generate CV pada kartu lowongan di atas untuk mulai. Hasilnya bisa disunting sebelum diunduh.
            </p>
          </CardContent>
        </Card>
      )}
    </div>
  );
};

export default CvDetailPage;
