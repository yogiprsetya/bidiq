'use client';

import { useState } from 'react';
import { CircleAlert, Save } from 'lucide-react';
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
        <CardTitle>Hasil generate</CardTitle>

        <CardDescription>
          Edit ringkasan dan skills sebelum simpan. Pengalaman diambil dari profil kamu.
        </CardDescription>
      </CardHeader>

      <CardContent className="space-y-6">
        <div className="space-y-2">
          <Label htmlFor="cv-summary">Ringkasan</Label>

          <Textarea
            id="cv-summary"
            rows={5}
            value={summary}
            onChange={(event) => setSummary(event.target.value)}
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="cv-skills">Skills</Label>

          <Input
            id="cv-skills"
            value={skills}
            placeholder="React, TypeScript"
            onChange={(event) => setSkills(event.target.value)}
          />

          <p className="text-muted-foreground text-xs">Pisahkan tiap skill dengan koma.</p>
        </div>

        <div className="space-y-3">
          <p className="text-sm font-medium">Pengalaman</p>

          {(value.experience ?? []).length === 0 ? (
            <p className="text-muted-foreground text-sm">Belum ada pengalaman hasil generate.</p>
          ) : (
            (value.experience ?? []).map((exp, index) => (
              <div key={`${exp.company}-${exp.title}-${index}`} className="bg-secondary/50 rounded-2xl p-4">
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
          <p
            role="alert"
            className="bg-destructive/10 text-destructive flex items-start gap-2 rounded-2xl px-4 py-3 text-sm"
          >
            <CircleAlert className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
            {error}
          </p>
        ) : null}

        <Button type="button" disabled={isSaving} onClick={handleSave} className="min-h-11">
          <Save aria-hidden="true" />
          {isSaving ? 'Menyimpan...' : 'Simpan perubahan'}
        </Button>
      </CardContent>
    </Card>
  );
};
