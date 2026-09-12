'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { createCv } from '~/hooks/use-cv';
import { useCredit } from '~/hooks/use-credit';
import { Badge } from '~/components/ui/badge';
import { Button } from '~/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '~/components/ui/card';
import { Input } from '~/components/ui/input';
import { Label } from '~/components/ui/label';
import { Textarea } from '~/components/ui/textarea';

const NewCvPage = () => {
  const router = useRouter();
  const { balance, isLoading: creditLoading } = useCredit();
  const [jobTitle, setJobTitle] = useState('');
  const [company, setCompany] = useState('');
  const [jobLink, setJobLink] = useState('');
  const [jobRequirement, setJobRequirement] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setError(null);

    if (!jobTitle.trim() || !company.trim() || !jobRequirement.trim()) {
      setError('Lengkapi judul job, perusahaan, dan requirement');
      return;
    }

    setIsSubmitting(true);

    try {
      const result = await createCv({
        jobTitle: jobTitle.trim(),
        company: company.trim(),
        ...(jobLink.trim() ? { jobLink: jobLink.trim() } : {}),
        jobRequirement: jobRequirement.trim(),
      });

      if (!result.success) {
        setError(result.error);
        return;
      }

      router.push(`/dashboard/cv/${result.cv.id}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal membuat CV');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <>
      <div className="mb-8">
        <h1 className="font-heading text-[32.5px] leading-[41.37px] font-bold tracking-tight">Buat CV</h1>

        <p className="text-muted-foreground mt-2 text-sm">Isi detail lowongan untuk generate CV tailored.</p>

        <div className="mt-4 flex items-center gap-3">
          <Badge variant="secondary" data-testid="credit-balance">
            {creditLoading ? 'Memuat credit…' : `${balance} credit`}
          </Badge>

          {!creditLoading && balance <= 0 ? (
            <p className="text-destructive text-sm">Credit habis — topup dulu sebelum generate.</p>
          ) : null}
        </div>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Detail Lowongan</CardTitle>

          <CardDescription>Generate memakai 1 credit. Edit hasil gratis.</CardDescription>
        </CardHeader>

        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <Label htmlFor="jobTitle">Judul Job</Label>

              <Input
                id="jobTitle"
                value={jobTitle}
                placeholder="Frontend Engineer"
                onChange={(event) => setJobTitle(event.target.value)}
              />
            </div>

            <div>
              <Label htmlFor="company">Perusahaan</Label>

              <Input
                id="company"
                value={company}
                placeholder="Acme"
                onChange={(event) => setCompany(event.target.value)}
              />
            </div>

            <div>
              <Label htmlFor="jobLink">Link Lowongan (opsional)</Label>

              <Input
                id="jobLink"
                type="url"
                value={jobLink}
                placeholder="https://example.com/jobs/1"
                onChange={(event) => setJobLink(event.target.value)}
              />
            </div>

            <div>
              <Label htmlFor="jobRequirement">Requirement</Label>

              <Textarea
                id="jobRequirement"
                rows={6}
                value={jobRequirement}
                placeholder="React, TypeScript, 3 tahun pengalaman"
                onChange={(event) => setJobRequirement(event.target.value)}
              />
            </div>

            {error ? (
              <p role="alert" className="text-destructive text-sm">
                {error}
              </p>
            ) : null}

            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting ? 'Membuat...' : 'Buat CV'}
            </Button>
          </form>
        </CardContent>
      </Card>
    </>
  );
};

export default NewCvPage;
