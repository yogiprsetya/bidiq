'use client';

import { useEffect, useState } from 'react';
import { useFieldArray, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Plus, Trash2 } from 'lucide-react';
import { useProfile, upsertProfile } from '~/hooks/use-profile';
import { MAX_PROFILE_LINKS, normalizeLinks } from '~/utils/profile-links';
import { profileSchema, zodFieldErrors, type ProfileInput } from '~/schema';
import { Button } from '~/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '~/components/ui/card';
import { Input } from '~/components/ui/input';
import { Label } from '~/components/ui/label';
import { Skeleton } from '~/components/ui/skeleton';
import { Textarea } from '~/components/ui/textarea';
import { toast } from '../ui/toast';

const profileFormSchema = z.object({
  fullName: z.string(),
  headline: z.string(),
  summary: z.string(),
  experience: z.array(
    z.object({
      company: z.string().min(1, 'Perusahaan wajib diisi'),
      title: z.string().min(1, 'Jabatan wajib diisi'),
      location: z.string().min(1, 'Lokasi wajib diisi'),
      start: z.string().min(1, 'Tanggal mulai wajib diisi'),
      end: z.string(),
      bullets: z.string(),
    })
  ),
  education: z.array(
    z.object({
      school: z.string().min(1, 'Institusi wajib diisi'),
      degree: z.string().min(1, 'Gelar wajib diisi'),
      location: z.string().min(1, 'Lokasi wajib diisi'),
      start: z.string().min(1, 'Tanggal mulai wajib diisi'),
      end: z.string(),
    })
  ),
  skills: z.string(),
  contact: z.object({
    email: z.string(),
    phone: z.string(),
    location: z.string(),
    links: z.array(
      z.object({ link: z.string(), label: z.string() }).superRefine((value, ctx) => {
        const hasLink = value.link.trim() !== '';
        const hasLabel = value.label.trim() !== '';

        if (hasLink && !hasLabel) ctx.addIssue({ code: 'custom', path: ['label'], message: 'Label wajib diisi' });
        if (hasLabel && !hasLink) ctx.addIssue({ code: 'custom', path: ['link'], message: 'URL wajib diisi' });
      })
    ),
  }),
});

type ProfileFormValues = z.infer<typeof profileFormSchema>;

const emptyProfile: ProfileFormValues = {
  fullName: '',
  headline: '',
  summary: '',
  experience: [],
  education: [],
  skills: '',
  contact: { email: '', phone: '', location: '', links: [] },
};

const asString = (value: unknown): string => (typeof value === 'string' ? value : '');

const joinList = (value: unknown, separator: string): string =>
  Array.isArray(value) ? (value as string[]).join(separator) : '';

const splitList = (value: string, separator: string): string[] =>
  value
    .split(separator)
    .map((part) => part.trim())
    .filter(Boolean);

const toFormValues = (profile: unknown): ProfileFormValues => {
  if (!profile || typeof profile !== 'object') return emptyProfile;

  const p = profile as Record<string, unknown>;

  return {
    fullName: asString(p.fullName),
    headline: asString(p.headline),
    summary: asString(p.summary),
    experience: Array.isArray(p.experience)
      ? (p.experience as Record<string, unknown>[]).map((e) => ({
          company: asString(e.company),
          title: asString(e.title),
          location: asString(e.location),
          start: asString(e.start),
          end: asString(e.end),
          bullets: joinList(e.bullets, '\n'),
        }))
      : [],
    education: Array.isArray(p.education)
      ? (p.education as Record<string, unknown>[]).map((e) => ({
          school: asString(e.school),
          degree: asString(e.degree),
          location: asString(e.location),
          start: asString(e.start),
          end: asString(e.end),
        }))
      : [],
    skills: joinList(p.skills, ', '),
    contact: {
      email: asString((p.contact as Record<string, string>)?.email),
      phone: asString((p.contact as Record<string, string>)?.phone),
      location: asString((p.contact as Record<string, string>)?.location),
      links: normalizeLinks((p.contact as Record<string, unknown>)?.links),
    },
  };
};

const toProfileInput = (values: ProfileFormValues): ProfileInput => ({
  fullName: values.fullName || undefined,
  headline: values.headline || undefined,
  summary: values.summary || undefined,
  experience: values.experience.map((e) => ({
    company: e.company,
    title: e.title,
    location: e.location,
    start: e.start,
    end: e.end || undefined,
    bullets: splitList(e.bullets, '\n'),
  })),
  education: values.education.map((e) => ({
    school: e.school,
    degree: e.degree,
    location: e.location,
    start: e.start,
    end: e.end || undefined,
  })),
  skills: splitList(values.skills, ','),
  contact: {
    email: values.contact.email || undefined,
    phone: values.contact.phone || undefined,
    location: values.contact.location || undefined,
    links: values.contact.links
      .map(({ link, label }) => ({ link: link.trim(), label: label.trim() }))
      .filter(({ link, label }) => link !== '' || label !== ''),
  },
});

const FieldError = ({ message }: { message?: string }) =>
  message ? <p className="text-destructive-ink mt-1 text-sm">{message}</p> : null;

export const ProfileForm = () => {
  const { profile, isLoading } = useProfile();
  const [serverError, setServerError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [saved, setSaved] = useState(false);

  const form = useForm<ProfileFormValues>({
    resolver: zodResolver(profileFormSchema),
    defaultValues: emptyProfile,
  });

  const experienceArray = useFieldArray({ control: form.control, name: 'experience' });
  const educationArray = useFieldArray({ control: form.control, name: 'education' });
  const linksArray = useFieldArray({ control: form.control, name: 'contact.links' });

  useEffect(() => {
    if (!isLoading) form.reset(toFormValues(profile));
  }, [profile, isLoading, form]);

  const onSubmit = async (values: ProfileFormValues) => {
    setServerError(null);
    setFieldErrors({});
    setSaved(false);

    const parsed = profileSchema.safeParse(toProfileInput(values));

    if (!parsed.success) {
      setServerError('Periksa kembali isian form.');
      setFieldErrors(zodFieldErrors(parsed.error));
      return;
    }

    const result = await upsertProfile(parsed.data);

    if (!result.success) {
      setServerError(result.error);
      setFieldErrors(result.fieldErrors ?? {});
      return;
    }

    toast.add({ description: 'Berhasil disimpan', type: 'success' });
    setSaved(true);
  };

  if (isLoading) {
    return (
      <div data-testid="profile-form-loading" className="flex flex-col gap-6">
        <Skeleton className="h-8 w-64" />
        <Skeleton className="h-12 w-full" />
        <Skeleton className="h-12 w-full" />
        <Skeleton className="h-24 w-full" />
      </div>
    );
  }

  return (
    <form onSubmit={form.handleSubmit(onSubmit)} className="flex flex-col gap-6">
      {serverError ? (
        <div role="alert" className="border-destructive/30 bg-destructive/10 rounded-control border p-4">
          <p className="text-destructive-ink text-sm font-bold">{serverError}</p>
          {Object.entries(fieldErrors).map(([field, message]) => (
            <p key={field} className="text-destructive-ink mt-1 text-sm">
              {message}
            </p>
          ))}
        </div>
      ) : null}

      {saved ? (
        <div role="status" className="rounded-control border p-4">
          <p className="text-sm">Profil tersimpan.</p>
        </div>
      ) : null}

      <Card>
        <CardHeader>
          <CardTitle>Informasi Dasar</CardTitle>
          <CardDescription>Nama, headline, dan ringkasan profesional kamu.</CardDescription>
        </CardHeader>

        <CardContent className="flex flex-col gap-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <Label htmlFor="fullName">Nama Lengkap</Label>
              <Input id="fullName" {...form.register('fullName')} />
              <FieldError message={form.formState.errors.fullName?.message} />
            </div>

            <div>
              <Label htmlFor="headline">Headline</Label>
              <Input id="headline" {...form.register('headline')} />
              <FieldError message={form.formState.errors.headline?.message} />
            </div>
          </div>

          <div>
            <Label htmlFor="summary">Ringkasan</Label>
            <Textarea id="summary" rows={4} {...form.register('summary')} />
            <FieldError message={form.formState.errors.summary?.message} />
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Kontak</CardTitle>
          <CardDescription>Email, telepon, lokasi, dan link.</CardDescription>
        </CardHeader>

        <CardContent className="flex flex-col gap-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <Label htmlFor="contact.email">Email</Label>
              <Input id="contact.email" type="email" {...form.register('contact.email')} />
              <FieldError message={form.formState.errors.contact?.email?.message} />
            </div>

            <div>
              <Label htmlFor="contact.phone">Telepon</Label>
              <Input id="contact.phone" {...form.register('contact.phone')} />
              <FieldError message={form.formState.errors.contact?.phone?.message} />
            </div>
          </div>

          <div>
            <Label htmlFor="contact.location">Lokasi</Label>
            <Input id="contact.location" {...form.register('contact.location')} />
            <FieldError message={form.formState.errors.contact?.location?.message} />
          </div>

          <div className="flex flex-col gap-3">
            <Label>Link</Label>

            {linksArray.fields.map((field, index) => (
              <div key={field.id} className="flex items-start gap-2">
                <div className="flex-1">
                  <Input
                    aria-label={`Label link ${index + 1}`}
                    placeholder="Label (mis. GitHub)"
                    maxLength={50}
                    {...form.register(`contact.links.${index}.label`)}
                  />
                  <FieldError message={form.formState.errors.contact?.links?.[index]?.label?.message} />
                </div>

                <div className="flex-[2]">
                  <Input
                    aria-label={`URL link ${index + 1}`}
                    placeholder="https://"
                    {...form.register(`contact.links.${index}.link`)}
                  />
                  <FieldError message={form.formState.errors.contact?.links?.[index]?.link?.message} />
                </div>

                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  aria-label={`Hapus link ${index + 1}`}
                  onClick={() => linksArray.remove(index)}
                >
                  <Trash2 />
                </Button>
              </div>
            ))}

            {linksArray.fields.length < MAX_PROFILE_LINKS && (
              <Button
                type="button"
                variant="outline"
                className="self-start"
                onClick={() => linksArray.append({ link: '', label: '' })}
              >
                <Plus /> Tambah link
              </Button>
            )}
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Pengalaman</CardTitle>
          <CardDescription>Riwayat pekerjaan kamu.</CardDescription>
        </CardHeader>

        <CardContent className="flex flex-col gap-4">
          {experienceArray.fields.map((field, index) => (
            <div key={field.id} className="rounded-menu border max-md:py-2 md:p-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <Label htmlFor={`experience.${index}.company`}>Perusahaan</Label>
                  <Input id={`experience.${index}.company`} {...form.register(`experience.${index}.company`)} />
                  <FieldError message={form.formState.errors.experience?.[index]?.company?.message} />
                </div>

                <div>
                  <Label htmlFor={`experience.${index}.title`}>Jabatan</Label>
                  <Input id={`experience.${index}.title`} {...form.register(`experience.${index}.title`)} />
                  <FieldError message={form.formState.errors.experience?.[index]?.title?.message} />
                </div>

                <div>
                  <Label htmlFor={`experience.${index}.location`}>Lokasi</Label>
                  <Input id={`experience.${index}.location`} {...form.register(`experience.${index}.location`)} />
                  <FieldError message={form.formState.errors.experience?.[index]?.location?.message} />
                </div>

                <div>
                  <Label htmlFor={`experience.${index}.start`}>Mulai</Label>
                  <Input
                    id={`experience.${index}.start`}
                    placeholder="2022-01"
                    {...form.register(`experience.${index}.start`)}
                  />
                  <FieldError message={form.formState.errors.experience?.[index]?.start?.message} />
                </div>

                <div>
                  <Label htmlFor={`experience.${index}.end`}>Selesai</Label>
                  <Input
                    id={`experience.${index}.end`}
                    placeholder="2023-01"
                    {...form.register(`experience.${index}.end`)}
                  />
                  <FieldError message={form.formState.errors.experience?.[index]?.end?.message} />
                </div>
              </div>

              <div className="mt-4">
                <Label htmlFor={`experience.${index}.bullets`}>Poin (satu per baris)</Label>
                <Textarea
                  id={`experience.${index}.bullets`}
                  rows={3}
                  {...form.register(`experience.${index}.bullets`)}
                />
                <FieldError message={form.formState.errors.experience?.[index]?.bullets?.message} />
              </div>

              <Button
                type="button"
                variant="destructive"
                size="sm"
                className="mt-4"
                onClick={() => experienceArray.remove(index)}
              >
                <Trash2 data-icon="inline-start" />
                Hapus
              </Button>
            </div>
          ))}

          <Button
            type="button"
            variant="outline"
            onClick={() =>
              experienceArray.append({ company: '', title: '', location: '', start: '', end: '', bullets: '' })
            }
          >
            <Plus data-icon="inline-start" />
            Tambah Pengalaman
          </Button>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Pendidikan</CardTitle>
          <CardDescription>Riwayat pendidikan kamu.</CardDescription>
        </CardHeader>

        <CardContent className="flex flex-col gap-4">
          {educationArray.fields.map((field, index) => (
            <div key={field.id} className="rounded-menu border max-md:py-2 md:p-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <Label htmlFor={`education.${index}.school`}>Sekolah / Universitas</Label>
                  <Input id={`education.${index}.school`} {...form.register(`education.${index}.school`)} />
                  <FieldError message={form.formState.errors.education?.[index]?.school?.message} />
                </div>

                <div>
                  <Label htmlFor={`education.${index}.degree`}>Gelar</Label>
                  <Input id={`education.${index}.degree`} {...form.register(`education.${index}.degree`)} />
                  <FieldError message={form.formState.errors.education?.[index]?.degree?.message} />
                </div>

                <div>
                  <Label htmlFor={`education.${index}.location`}>Lokasi</Label>
                  <Input id={`education.${index}.location`} {...form.register(`education.${index}.location`)} />
                  <FieldError message={form.formState.errors.education?.[index]?.location?.message} />
                </div>

                <div>
                  <Label htmlFor={`education.${index}.start`}>Mulai</Label>
                  <Input
                    id={`education.${index}.start`}
                    placeholder="2018"
                    {...form.register(`education.${index}.start`)}
                  />
                  <FieldError message={form.formState.errors.education?.[index]?.start?.message} />
                </div>

                <div>
                  <Label htmlFor={`education.${index}.end`}>Selesai</Label>
                  <Input
                    id={`education.${index}.end`}
                    placeholder="2022"
                    {...form.register(`education.${index}.end`)}
                  />
                  <FieldError message={form.formState.errors.education?.[index]?.end?.message} />
                </div>
              </div>

              <Button
                type="button"
                variant="destructive"
                size="sm"
                className="mt-4"
                onClick={() => educationArray.remove(index)}
              >
                <Trash2 data-icon="inline-start" />
                Hapus
              </Button>
            </div>
          ))}

          <Button
            type="button"
            variant="outline"
            onClick={() => educationArray.append({ school: '', degree: '', location: '', start: '', end: '' })}
          >
            <Plus data-icon="inline-start" />
            Tambah Pendidikan
          </Button>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Skills</CardTitle>
          <CardDescription>Pisahkan dengan koma.</CardDescription>
        </CardHeader>

        <CardContent>
          <Label htmlFor="skills">Skills</Label>
          <Input id="skills" placeholder="React, TypeScript, Node.js" {...form.register('skills')} />
          <FieldError message={form.formState.errors.skills?.message} />
        </CardContent>
      </Card>

      <div className="flex justify-end gap-2">
        <Button type="submit" disabled={form.formState.isSubmitting}>
          {form.formState.isSubmitting ? 'Menyimpan...' : 'Simpan'}
        </Button>
      </div>
    </form>
  );
};
