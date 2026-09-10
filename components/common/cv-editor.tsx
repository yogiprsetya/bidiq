'use client';

import { useState } from 'react';
import { Button } from '~/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '~/components/ui/card';
import { Input } from '~/components/ui/input';
import { Label } from '~/components/ui/label';
import { Textarea } from '~/components/ui/textarea';
import type { CvGeneratedContentParsed } from '~/schema';

type CvEditorProps = {
  value: CvGeneratedContentParsed;
  onSave: (content: CvGeneratedContentParsed) => void | Promise<void>;
  isSaving?: boolean;
};

const splitSkills = (raw: string): string[] =>
  raw
    .split(',')
    .map((part) => part.trim())
    .filter(Boolean);

export const CvEditor = ({ value, onSave, isSaving = false }: CvEditorProps) => {
  const [summary, setSummary] = useState(value.summary);
  const [skills, setSkills] = useState((value.skills ?? []).join(', '));
  const [error, setError] = useState<string | null>(null);
  const [lastValue, setLastValue] = useState(value);

  if (value !== lastValue) {
    setLastValue(value);
    setSummary(value.summary);
    setSkills((value.skills ?? []).join(', '));
    setError(null);
  }

  const handleSave = async () => {
    if (!summary.trim()) {
      setError('Ringkasan wajib diisi');
      return;
    }

    setError(null);

    await onSave({
      summary: summary.trim(),
      experience: value.experience ?? [],
      skills: splitSkills(skills),
    });
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle>Hasil Generate</CardTitle>

        <CardDescription>Edit ringkasan dan skills sebelum simpan.</CardDescription>
      </CardHeader>

      <CardContent className="space-y-4">
        <div>
          <Label htmlFor="cv-summary">Ringkasan</Label>
          <Textarea
            id="cv-summary"
            rows={5}
            value={summary}
            onChange={(event) => setSummary(event.target.value)}
          />
        </div>

        <div>
          <Label htmlFor="cv-skills">Skills</Label>
          <Input
            id="cv-skills"
            value={skills}
            placeholder="React, TypeScript"
            onChange={(event) => setSkills(event.target.value)}
          />
        </div>

        <div className="space-y-3">
          <p className="text-sm font-medium">Pengalaman</p>

          {(value.experience ?? []).length === 0 ? (
            <p className="text-muted-foreground text-sm">Belum ada pengalaman hasil generate.</p>
          ) : (
            (value.experience ?? []).map((exp, index) => (
              <div key={`${exp.company}-${exp.title}-${index}`} className="rounded-lg border p-4">
                <div className="grid gap-2 sm:grid-cols-2">
                  <Input aria-label="Perusahaan" value={exp.company} readOnly />
                  <Input aria-label="Jabatan" value={exp.title} readOnly />
                </div>

                <ul className="mt-3 list-disc space-y-1 pl-5">
                  {(exp.bullets ?? []).map((bullet) => (
                    <li key={bullet} className="text-sm">
                      {bullet}
                    </li>
                  ))}
                </ul>
              </div>
            ))
          )}
        </div>

        {error ? (
          <p role="alert" className="text-destructive text-sm">
            {error}
          </p>
        ) : null}

        <Button type="button" disabled={isSaving} onClick={handleSave}>
          {isSaving ? 'Menyimpan...' : 'Simpan'}
        </Button>
      </CardContent>
    </Card>
  );
};
