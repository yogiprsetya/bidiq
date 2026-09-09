'use client';

import Link from 'next/link';
import { useState } from 'react';
import { upsertProfile } from '~/hooks/use-profile';
import type { ProfileParsed } from '~/schema';
import { MAX_CV_UPLOAD_BYTES } from '~/utils/llm/parse-cv';
import { Button, buttonVariants } from '~/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '~/components/ui/card';
import { Input } from '~/components/ui/input';
import { Label } from '~/components/ui/label';

const UploadPage = () => {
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

      const response = await fetch('/api/profile/parse', {
        method: 'POST',
        body: formData,
      });

      const body = await response.json().catch(() => ({}));

      if (!response.ok) {
        setError(body.error?.message || 'Gagal mem-parse CV');
        return;
      }

      setParsed(body.data.profile as ProfileParsed);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal mem-parse CV');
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
          <h1 className="text-2xl font-semibold tracking-tight">Upload CV</h1>
          <p className="text-muted-foreground mt-2 text-sm">
            Upload CV PDF (maks 5MB) untuk mengisi profil otomatis.
          </p>
        </div>

        <Link href="/dashboard/profile" className={buttonVariants({ variant: 'outline', size: 'sm' })}>
          Lihat Profil
        </Link>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>File CV</CardTitle>
          <CardDescription>Pilih file PDF, lalu parse untuk preview sebelum simpan.</CardDescription>
        </CardHeader>

        <CardContent className="space-y-4">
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
            <p role="alert" className="text-destructive text-sm">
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

          <CardContent className="space-y-3">
            {typeof parsed.fullName === 'string' ? <p className="text-sm font-medium">{parsed.fullName}</p> : null}
            {typeof parsed.headline === 'string' ? (
              <p className="text-muted-foreground text-sm">{parsed.headline}</p>
            ) : null}
            {typeof parsed.summary === 'string' ? <p className="text-sm">{parsed.summary}</p> : null}

            {Array.isArray(parsed.skills) && (parsed.skills as string[]).length > 0 ? (
              <p className="text-sm">Skills: {(parsed.skills as string[]).join(', ')}</p>
            ) : null}

            <Button onClick={handleSave} disabled={saving} type="button">
              {saving ? 'Menyimpan...' : 'Simpan ke Profil'}
            </Button>
          </CardContent>
        </Card>
      ) : null}
    </>
  );
};

export default UploadPage;
