'use client';

import Link from 'next/link';
import { useParams } from 'next/navigation';
import { useState } from 'react';
import { generateCv, saveCvContent, useCv } from '~/hooks/use-cv';
import { useCredit } from '~/hooks/use-credit';
import { CvEditor } from '~/components/common/cv-editor';
import { Badge } from '~/components/ui/badge';
import { Button, buttonVariants } from '~/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '~/components/ui/card';
import { Skeleton } from '~/components/ui/skeleton';
import type { CvGeneratedContentParsed } from '~/schema';
import { toast } from 'sonner';

const CvDetailPage = () => {
  const params = useParams<{ id: string }>();
  const id = typeof params?.id === 'string' ? params.id : '';
  const { cv, error, isLoading, mutate } = useCv(id);
  const { balance, isLoading: creditLoading } = useCredit();
  const [actionError, setActionError] = useState<string | null>(null);
  const [isGenerating, setIsGenerating] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  if (isLoading) {
    return (
      <div data-testid="cv-detail-loading" className="space-y-4">
        <Skeleton className="h-8 w-48" />
        <Skeleton className="h-4 w-64" />
        <Skeleton className="h-48 w-full" />
      </div>
    );
  }

  if (error || !cv) {
    return (
      <>
        <h1 className="text-3xl font-bold tracking-tight">Detail CV</h1>
        <p className="text-destructive mt-6 text-sm">Gagal memuat CV.</p>
      </>
    );
  }

  const handleGenerate = async () => {
    setActionError(null);
    setSaved(false);

    if (!creditLoading && balance < 1) {
      toast.error('Credit habis - topup dulu sebelum generate.');
      return;
    }

    setIsGenerating(true);

    try {
      const result = await generateCv(cv.id);

      if (!result.success) {
        setActionError(result.error);
        return;
      }

      await mutate();
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Gagal generate CV');
    } finally {
      setIsGenerating(false);
    }
  };

  const handleSave = async (content: CvGeneratedContentParsed) => {
    setActionError(null);
    setSaved(false);
    setIsSaving(true);

    try {
      const result = await saveCvContent(cv.id, content);

      if (!result.success) {
        setActionError(result.error);
        return;
      }

      setSaved(true);
      await mutate();
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Gagal menyimpan CV');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <>
      <div className="mb-8">
        <h1 className="text-3xl font-bold tracking-tight">{cv.jobTitle}</h1>
        <p className="text-muted-foreground mt-2 text-sm">{cv.company}</p>

        <div className="mt-4 flex flex-wrap items-center gap-3">
          <Badge variant="secondary" className="capitalize">
            {cv.status}
          </Badge>

          <Badge variant="secondary" data-testid="credit-balance">
            {creditLoading ? 'Memuat credit…' : `${balance} credit`}
          </Badge>
        </div>
      </div>

      <Card className="mb-6">
        <CardHeader>
          <CardTitle>Lowongan</CardTitle>
          <CardDescription>Generate memakai 1 credit. Regen kena 1 credit lagi.</CardDescription>
        </CardHeader>

        <CardContent className="space-y-3">
          <p className="text-sm">{cv.jobRequirement}</p>

          {cv.jobLink ? (
            <Link
              href={cv.jobLink}
              target="_blank"
              rel="noopener noreferrer"
              className="text-sm font-medium underline underline-offset-4"
            >
              Lihat lowongan
            </Link>
          ) : null}

          <div className="flex flex-wrap items-center gap-3 pt-2">
            <Button type="button" disabled={isGenerating} onClick={handleGenerate}>
              {isGenerating ? 'Generating...' : 'Generate'}
            </Button>

            {cv.generatedContent ? (
              <Link href={`/api/cv/${cv.id}/pdf`} className={buttonVariants({ variant: 'outline', size: 'sm' })}>
                Download PDF
              </Link>
            ) : null}
          </div>

          {actionError ? (
            <p role="alert" className="text-destructive text-sm">
              {actionError}
            </p>
          ) : null}

          {saved ? (
            <p role="status" className="text-sm">
              Perubahan tersimpan.
            </p>
          ) : null}
        </CardContent>
      </Card>

      {cv.generatedContent ? (
        <CvEditor
          value={cv.generatedContent as CvGeneratedContentParsed}
          onSave={handleSave}
          isSaving={isSaving}
        />
      ) : (
        <Card>
          <CardContent className="py-12 text-center">
            <p className="text-muted-foreground text-sm">Belum ada hasil generate. Klik Generate untuk mulai.</p>
          </CardContent>
        </Card>
      )}
    </>
  );
};

export default CvDetailPage;
