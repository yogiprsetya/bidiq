'use client';

import Link from 'next/link';
import { useParams } from 'next/navigation';
import { useState } from 'react';
import {
  ArrowLeft,
  Briefcase,
  Building2,
  ChevronDown,
  Coins,
  ExternalLink,
  FileText,
  RefreshCw,
  Save,
} from 'lucide-react';
import { generateCv, saveCvContent, useCv } from '~/hooks/use-cv';
import { useCredit } from '~/hooks/use-credit';
import { upsertProfile, useProfile } from '~/hooks/use-profile';
import { CvPreview } from '~/components/common/cv-preview';
import { DownloadPdfButton } from '~/components/common/download-pdf-button';
import { STATUS_BADGE_VARIANT } from '~/components/common/cv-card';
import { Badge } from '~/components/ui/badge';
import { Button, buttonVariants } from '~/components/ui/button';
import { Card, CardAction, CardContent, CardDescription, CardHeader, CardTitle } from '~/components/ui/card';
import { Skeleton } from '~/components/ui/skeleton';
import type { Profile } from '~/db/schema';
import type { CvGeneratedContentParsed, CvStatus, ProfileInput } from '~/schema';
import { toast } from '~/components/ui/toast';
import { cn } from '~/utils/css';

const getErrorMessage = (error: unknown, fallback: string): string =>
  error instanceof Error ? error.message : fallback;

const toProfileInput = (profile: Profile): ProfileInput => ({
  fullName: profile.fullName ?? undefined,
  headline: profile.headline ?? undefined,
  summary: profile.summary ?? undefined,
  experience: profile.experience ?? [],
  education: profile.education ?? [],
  skills: profile.skills ?? [],
  contact: {
    email: profile.contact.email ?? undefined,
    phone: profile.contact.phone ?? undefined,
    location: profile.contact.location ?? undefined,
    links: profile.contact.links ?? [],
  },
});

const BackToListLink = () => (
  <Link href="/dashboard/cv" className={buttonVariants({ variant: 'ghost', size: 'sm', className: 'w-fit' })}>
    <ArrowLeft aria-hidden="true" />
    Kembali ke daftar
  </Link>
);

const CvDetailPage = () => {
  const params = useParams<{ id: string }>();
  const id = typeof params?.id === 'string' ? params.id : '';

  const [isGenerating, setIsGenerating] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [draft, setDraft] = useState<CvGeneratedContentParsed | null>(null);
  const [profileDraft, setProfileDraft] = useState<Profile | null>(null);
  const [jobCardOverride, setJobCardOverride] = useState<boolean | null>(null);

  const { cv, error, isLoading, mutate } = useCv(id);
  const { balance, isLoading: creditLoading } = useCredit();
  const { profile, mutate: mutateProfile } = useProfile();

  const serverContent = cv?.generatedContent as CvGeneratedContentParsed | null | undefined;
  const hasResult = Boolean(serverContent);
  const isJobCardOpen = jobCardOverride ?? !hasResult;
  const generateLabel = isGenerating ? 'Menyusun CV...' : hasResult ? 'Generate ulang' : 'Generate CV';

  // Local edits only — null means "no edits, show server data".
  // This avoids syncing server data into state via effects.
  const editorValue = draft ?? serverContent ?? null;
  const editorProfile = profileDraft ?? profile ?? null;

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
        <BackToListLink />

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
      toast.add({ title: getErrorMessage(err, 'Gagal generate CV'), type: 'error' });
    } finally {
      setIsGenerating(false);
    }
  };

  const handleSave = async () => {
    if (!editorValue) return;

    if (!editorValue.summary.trim()) {
      toast.add({ title: 'Ringkasan wajib diisi', type: 'error' });
      return;
    }

    setIsSaving(true);

    try {
      const result = await saveCvContent(cv.id, { ...editorValue, summary: editorValue.summary.trim() });

      if (!result.success) {
        toast.add({ title: result.error, type: 'error' });

        return;
      }

      if (profileDraft) {
        const profileResult = await upsertProfile(toProfileInput(profileDraft));

        if (!profileResult.success) {
          toast.add({ title: profileResult.error, type: 'error' });

          return;
        }
      }

      toast.add({ title: 'Perubahan tersimpan', type: 'success' });
      await mutate();
      await mutateProfile();
    } catch (err) {
      toast.add({ title: getErrorMessage(err, 'Gagal menyimpan CV'), type: 'error' });
    } finally {
      setIsSaving(false);
    }
  };

  const statusVariant = STATUS_BADGE_VARIANT[cv.status as CvStatus] ?? 'secondary';

  return (
    <div className="mx-auto w-full max-w-4xl space-y-6">
      <BackToListLink />

      <div className="flex items-start justify-between">
        <div className="grow-0">
          <div className="mb-4 flex flex-wrap items-center gap-2">
            <Badge variant={statusVariant} className="capitalize">
              {cv.status}
            </Badge>

            <Badge variant="secondary" data-testid="credit-balance">
              <Coins className="size-3" aria-hidden="true" />
              {creditLoading ? 'Memuat credit…' : `${balance} credit tersisa`}
            </Badge>
          </div>

          <h1 className="text-3xl font-bold tracking-tight text-balance">{cv.jobTitle}</h1>

          <p className="text-muted-foreground mt-2 flex items-center gap-1.5 text-sm">
            <Building2 className="size-4 shrink-0" aria-hidden="true" />
            {cv.company}
          </p>
        </div>

        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <Button
            type="button"
            disabled={isGenerating}
            onClick={handleGenerate}
            aria-busy={isGenerating}
            className="min-h-11 w-full sm:w-auto"
          >
            <RefreshCw className={cn('size-4', isGenerating && 'animate-spin')} aria-hidden="true" />
            {generateLabel}
          </Button>

          {hasResult && <DownloadPdfButton filename={`cv-${cv.jobTitle}-${cv.company}.pdf`} />}
        </div>
      </div>

      <Card data-testid="job-card">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Briefcase className="size-5 shrink-0" aria-hidden="true" />
            Lowongan dituju
          </CardTitle>

          <CardDescription>Generate memakai 1 credit. Generate ulang memakai 1 credit lagi.</CardDescription>

          <CardAction>
            <Button
              type="button"
              variant="ghost"
              size="icon-sm"
              onClick={() => setJobCardOverride(!isJobCardOpen)}
              aria-expanded={isJobCardOpen}
              aria-controls="job-card-content"
              aria-label={isJobCardOpen ? 'Ciutkan lowongan' : 'Buka lowongan'}
            >
              <ChevronDown
                className={cn('size-4 transition-transform', !isJobCardOpen && '-rotate-90')}
                aria-hidden="true"
              />
            </Button>
          </CardAction>
        </CardHeader>

        {isJobCardOpen && (
          <CardContent id="job-card-content" className="space-y-4">
            <p className="text-sm leading-relaxed whitespace-pre-line">{cv.jobRequirement}</p>

            {cv.jobLink && (
              <Link
                href={cv.jobLink}
                target="_blank"
                rel="noopener noreferrer"
                className={buttonVariants({ variant: 'outline', size: 'sm', className: 'w-fit' })}
              >
                <ExternalLink aria-hidden="true" />
                Lihat lowongan
              </Link>
            )}
          </CardContent>
        )}
      </Card>

      {hasResult && editorValue ? (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-muted-foreground text-xs">
              Klik kolom mana pun untuk mengedit. Perubahan tersimpan otomatis ke server saat kamu klik Simpan.
            </p>

            <Button
              type="button"
              disabled={isSaving || isGenerating}
              size="xs"
              variant="secondary"
              onClick={handleSave}
              className="min-h-11"
            >
              <Save aria-hidden="true" />
              {isSaving ? 'Menyimpan...' : 'Simpan perubahan'}
            </Button>
          </div>

          <CvPreview
            profile={editorProfile}
            value={editorValue}
            onChange={setDraft}
            onProfileChange={setProfileDraft}
          />
        </div>
      ) : (
        <Card>
          <CardContent className="flex flex-col items-center gap-3 py-12 text-center">
            <span className="bg-secondary text-secondary-foreground rounded-full p-3">
              <FileText className="size-6" aria-hidden="true" />
            </span>

            <p className="font-semibold">Belum ada hasil generate</p>

            <p className="text-muted-foreground max-w-md text-sm">
              Klik Generate CV pada lowongan di atas untuk mulai. Hasilnya bisa disunting sebelum diunduh.
            </p>
          </CardContent>
        </Card>
      )}
    </div>
  );
};

export default CvDetailPage;
