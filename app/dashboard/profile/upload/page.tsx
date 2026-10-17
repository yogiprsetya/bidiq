'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { httpClient, getErrorMessage } from '~/config/http-client';
import { upsertProfile } from '~/hooks/use-profile';
import type { ProfileParsed } from '~/schema';
import { MAX_CV_UPLOAD_BYTES } from '~/utils/llm/parse-cv';
import { Button, buttonVariants } from '~/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '~/components/ui/card';
import { Input } from '~/components/ui/input';
import { Label } from '~/components/ui/label';

const UploadPage = () => {
  const router = useRouter();
  const [file, setFile] = useState<File | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [parsed, setParsed] = useState<ProfileParsed | null>(null);
  const [parsing, setParsing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  const handleParse = async () => {
    setError(null);
    setSaved(false);

    if (!file) {
      setError('Pilih file CV terlebih dahulu');
      return;
    }

    if (file.size > MAX_CV_UPLOAD_BYTES) {
      setError('Ukuran file melebihi 5MB');
      return;
    }

    setParsing(true);

    try {
      const formData = new FormData();
      formData.set('file', file);

      const data = await httpClient.upload<{ profile: ProfileParsed }>('/api/profile/parse', formData);

      setParsed(data.profile);
    } catch (err) {
      setError(getErrorMessage(err, 'Gagal mem-parse CV'));
    } finally {
      setParsing(false);
    }
  };

  const handleSave = async () => {
    if (!parsed) return;

    setSaving(true);
    setError(null);

    try {
      const result = await upsertProfile(parsed);

      if (!result.success) {
        setError(result.error);
        return;
      }

      setSaved(true);
      router.replace('/dashboard');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal menyimpan profil');
    } finally {
      setSaving(false);
    }
  };

  return (
    <>
      <div className="mb-8 flex items-start justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Upload CV</h1>
          <p className="text-muted-foreground mt-2 text-sm">
            Upload CV PDF (maks 5MB) untuk mengisi profil otomatis.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Link href="/dashboard/onboarding" className={buttonVariants({ variant: 'ghost', size: 'sm' })}>
            Pilihan Onboarding
          </Link>
          <Link href="/dashboard/profile" className={buttonVariants({ variant: 'outline', size: 'sm' })}>
            Lihat Profil
          </Link>
        </div>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>File CV</CardTitle>
          <CardDescription>Pilih file PDF, lalu parse untuk preview sebelum simpan.</CardDescription>
        </CardHeader>

        <CardContent className="flex flex-col gap-4">
          <div>
            <Label htmlFor="cv-file">File CV</Label>
            <Input
              id="cv-file"
              type="file"
              accept=".pdf,application/pdf"
              onChange={(event) => {
                const next = event.target.files?.[0] ?? null;
                setFile(next);
                setParsed(null);
                setSaved(false);
                setError(null);
              }}
            />
          </div>

          <Button onClick={handleParse} disabled={parsing} type="button">
            {parsing ? 'Memproses...' : 'Parse CV'}
          </Button>

          {error ? (
            <p role="alert" className="text-destructive-ink text-sm">
              {error}
            </p>
          ) : null}

          {saved ? (
            <p role="status" className="text-sm">
              Profil tersimpan.{' '}
              <Link href="/dashboard/profile" className="font-medium underline underline-offset-4">
                Lihat profil
              </Link>
            </p>
          ) : null}
        </CardContent>
      </Card>

      {parsed ? (
        <Card className="mt-6" data-testid="parse-preview">
          <CardHeader>
            <CardTitle>Preview Hasil Parse</CardTitle>
            <CardDescription>Periksa hasil sebelum simpan ke profil.</CardDescription>
          </CardHeader>

          <CardContent className="flex flex-col gap-3">
            {typeof parsed.fullName === 'string' ? <p className="text-sm font-medium">{parsed.fullName}</p> : null}
            {typeof parsed.headline === 'string' ? (
              <p className="text-muted-foreground text-sm">{parsed.headline}</p>
            ) : null}
            {typeof parsed.summary === 'string' ? <p className="text-sm">{parsed.summary}</p> : null}

            {parsed.skills.length > 0 ? <p className="text-sm">Skills: {parsed.skills.join(', ')}</p> : null}

            {Array.isArray(parsed.experience) && parsed.experience.length > 0 ? (
              <div className="text-sm">
                <span className="font-medium">Pengalaman ({parsed.experience.length}):</span>
                <ul className="text-muted-foreground mt-1 flex list-disc flex-col gap-1 pl-4">
                  {parsed.experience.map((exp, idx) => (
                    <li key={`${exp.company}-${exp.title}-${idx}`}>
                      <span className="text-foreground font-medium">{exp.title}</span> di {exp.company}
                    </li>
                  ))}
                </ul>
              </div>
            ) : null}

            {Array.isArray(parsed.education) && parsed.education.length > 0 ? (
              <div className="text-sm">
                <span className="font-medium">Pendidikan ({parsed.education.length}):</span>
                <ul className="text-muted-foreground mt-1 flex list-disc flex-col gap-1 pl-4">
                  {parsed.education.map((edu, idx) => (
                    <li key={`${edu.school}-${edu.degree}-${idx}`}>
                      <span className="text-foreground font-medium">{edu.degree}</span> di {edu.school}
                    </li>
                  ))}
                </ul>
              </div>
            ) : null}

            <div className="mt-2 flex flex-col gap-2 sm:flex-row">
              <Button onClick={handleSave} disabled={saving} type="button" className="flex-1">
                {saving ? 'Menyimpan...' : 'Simpan ke Profil'}
              </Button>
              <Button
                variant="outline"
                type="button"
                disabled={saving}
                onClick={() => {
                  setParsed(null);
                  setFile(null);
                  setError(null);
                }}
              >
                Batal
              </Button>
            </div>
          </CardContent>
        </Card>
      ) : null}
    </>
  );
};

export default UploadPage;
