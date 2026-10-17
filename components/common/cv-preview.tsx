'use client';

import type { ReactNode } from 'react';
import { Plus, X } from 'lucide-react';
import type { Profile, ProfileLink } from '~/db/schema';
import type { CvGeneratedContentParsed } from '~/schema';
import { cn } from '~/utils/css';
import { MAX_PROFILE_LINKS, upgradeLegacyLinks } from '~/utils/profile-links';
import { Badge } from '../ui/badge';
import { Button } from '../ui/button';

type ExperienceItem = CvGeneratedContentParsed['experience'][number];
type EducationItem = Profile['education'][number];

type CvPreviewProps = {
  profile: Profile | null;
  value: CvGeneratedContentParsed;
  onChange: (content: CvGeneratedContentParsed) => void;
  onProfileChange: (profile: Profile) => void;
};

const EMPTY_PROFILE: Profile = {
  userId: '',
  fullName: '',
  headline: '',
  summary: '',
  experience: [],
  education: [],
  skills: [],
  contact: {},
  updatedAt: new Date(),
};

const fieldClass =
  'w-full bg-transparent outline-none focus-visible:ring-2 focus-visible:ring-primary/30 rounded-sm';

const contactFieldClass =
  'field-sizing-content w-auto max-w-full bg-transparent outline-none focus-visible:ring-2 focus-visible:ring-primary/30 rounded-sm';

const replaceAt = <T,>(list: T[], index: number, item: T): T[] => {
  const next = [...list];

  next[index] = item;

  return next;
};

const removeAt = <T,>(list: T[], index: number): T[] => list.filter((_, i) => i !== index);

const formatPeriod = (start?: string | null, end?: string | null): string =>
  [start, end].filter(Boolean).join(' - ');

const parsePeriod = (raw: string): { start: string; end?: string } => {
  const [start = '', end] = raw.split('-').map((part) => part.trim());

  return { start, end: end || undefined };
};

// Keeps blank rows (unlike normalizeLinks) so they stay editable while typing.
const readLinks = (value: unknown): ProfileLink[] => {
  const upgraded = upgradeLegacyLinks(value);

  if (!Array.isArray(upgraded)) return [];

  return upgraded
    .filter((item): item is Record<string, unknown> => item != null && typeof item === 'object')
    .map((item) => ({
      link: typeof item.link === 'string' ? item.link : '',
      label: typeof item.label === 'string' ? item.label : '',
    }));
};

const isSafeHttpUrl = (value: string): boolean => /^https?:\/\//i.test(value.trim());

const autoSize = (value: string | null | undefined, min: number): number =>
  Math.max((value?.length ?? 0) + 1, min);

const SectionHeading = ({ title }: { title: string }) => (
  <>
    {/* Tracked uppercase is the CV's own document convention, not page
        decoration: the preview is the artefact the user sends to employers, and
        letter-spaced section labels are what a printed resumé looks like. */}
    <h3 className="text-foreground text-xs font-bold tracking-widest uppercase">{title}</h3>
    <div className="border-muted-foreground border-t" />
  </>
);

const ContactSeparator = () => (
  <span aria-hidden="true" className="text-muted-foreground font-bold select-none">
    ·
  </span>
);

const AddButton = ({
  onClick,
  className,
  children,
}: {
  onClick: () => void;
  className?: string;
  children: ReactNode;
}) => (
  <Button variant="cv-add" className={cn('print:hidden', className)} onClick={onClick}>
    {children}
  </Button>
);

const RemoveButton = ({
  label,
  onClick,
  className,
  iconClassName = 'size-3',
}: {
  label: string;
  onClick: () => void;
  className?: string;
  iconClassName?: string;
}) => (
  <Button variant="cv-remove" className={cn('print:hidden', className)} aria-label={label} onClick={onClick}>
    <X className={iconClassName} aria-hidden="true" />
  </Button>
);

export const CvPreview = ({ profile, value, onChange, onProfileChange }: CvPreviewProps) => {
  const prof = profile ?? EMPTY_PROFILE;

  const updateProfile = (patch: Partial<Profile>) => {
    onProfileChange({ ...prof, ...patch });
  };

  const updateContact = (patch: Partial<Profile['contact']>) => {
    onProfileChange({ ...prof, contact: { ...prof.contact, ...patch } });
  };

  const updateSummary = (summary: string) => {
    onChange({ ...value, summary });
  };

  const updateExperience = (index: number, experience: ExperienceItem) => {
    onChange({ ...value, experience: replaceAt(value.experience, index, experience) });
  };

  const addExperience = () => {
    onChange({
      ...value,
      experience: [...value.experience, { company: '', title: '', location: '', start: '', bullets: [] }],
    });
  };

  const removeExperience = (index: number) => {
    onChange({ ...value, experience: removeAt(value.experience, index) });
  };

  const updateBullet = (expIndex: number, bulletIndex: number, bullet: string) => {
    const exp = value.experience[expIndex];

    if (!exp) return;

    updateExperience(expIndex, { ...exp, bullets: replaceAt(exp.bullets ?? [], bulletIndex, bullet) });
  };

  const addBullet = (expIndex: number) => {
    const exp = value.experience[expIndex];

    if (!exp) return;

    updateExperience(expIndex, { ...exp, bullets: [...(exp.bullets ?? []), ''] });
  };

  const removeBullet = (expIndex: number, bulletIndex: number) => {
    const exp = value.experience[expIndex];

    if (!exp) return;

    updateExperience(expIndex, { ...exp, bullets: removeAt(exp.bullets ?? [], bulletIndex) });
  };

  const updateSkill = (index: number, skill: string) => {
    onChange({ ...value, skills: replaceAt(value.skills ?? [], index, skill) });
  };

  const addSkill = () => {
    onChange({ ...value, skills: [...(value.skills ?? []), ''] });
  };

  const removeSkill = (index: number) => {
    onChange({ ...value, skills: removeAt(value.skills ?? [], index) });
  };

  const updateEducation = (index: number, education: EducationItem) => {
    updateProfile({ education: replaceAt(prof.education, index, education) });
  };

  const addEducation = () => {
    updateProfile({ education: [...prof.education, { school: '', degree: '', location: '', start: '' }] });
  };

  const removeEducation = (index: number) => {
    updateProfile({ education: removeAt(prof.education, index) });
  };

  const links = readLinks(prof.contact.links);

  const printContact: ReactNode[] = [
    ...[prof.contact.email, prof.contact.phone, prof.contact.location].map((part) => part?.trim()).filter(Boolean),
    ...links
      .filter(({ link, label }) => label.trim() !== '' && isSafeHttpUrl(link))
      .map(({ link, label }) => (
        <a key={link} href={link.trim()} target="_blank" rel="noopener noreferrer">
          {label.trim()}
        </a>
      )),
  ];

  const updateLink = (index: number, patch: Partial<ProfileLink>) => {
    updateContact({ links: replaceAt(links, index, { ...links[index], ...patch }) });
  };

  const addLink = () => {
    updateContact({ links: [...links, { link: '', label: '' }] });
  };

  const removeLink = (index: number) => {
    updateContact({ links: removeAt(links, index) });
  };

  return (
    <div data-testid="cv-preview" className="cv-preview">
      <div className="space-y-4">
        <section>
          <input
            aria-label="Nama lengkap"
            data-cv-field="full-name"
            placeholder="Your Name"
            value={prof.fullName ?? ''}
            onChange={(event) => updateProfile({ fullName: event.target.value })}
            className={cn(fieldClass, 'text-xl font-bold')}
          />

          <input
            aria-label="Judul profesional"
            data-cv-field="headline"
            placeholder="Your professional title"
            value={value.headline ?? prof.headline ?? ''}
            onChange={(event) => updateProfile({ headline: event.target.value })}
            className={cn(fieldClass, 'text-muted-foreground text-sm')}
          />

          {printContact.length > 0 && (
            <p data-testid="cv-contact-print" className="hidden text-xs print:block">
              {printContact.map((part, index) => (
                <span key={index}>
                  {index > 0 && '   ·   '}
                  {part}
                </span>
              ))}
            </p>
          )}

          <div className="flex flex-wrap items-center gap-x-2 gap-y-1 pt-1 text-xs print:hidden">
            <input
              aria-label="Email"
              data-cv-field="contact-email"
              placeholder="email@example.com"
              value={prof.contact.email ?? ''}
              size={autoSize(prof.contact.email, 17)}
              onChange={(event) => updateContact({ email: event.target.value })}
              className={contactFieldClass}
            />

            <ContactSeparator />

            <input
              aria-label="Telepon"
              data-cv-field="contact-phone"
              placeholder="(555) 555-5555"
              value={prof.contact.phone ?? ''}
              size={autoSize(prof.contact.phone, 14)}
              onChange={(event) => updateContact({ phone: event.target.value })}
              className={contactFieldClass}
            />

            <ContactSeparator />

            <input
              aria-label="Lokasi"
              data-cv-field="contact-location"
              placeholder="City, State"
              value={prof.contact.location ?? ''}
              size={autoSize(prof.contact.location, 11)}
              onChange={(event) => updateContact({ location: event.target.value })}
              className={contactFieldClass}
            />

            {links.map((item, index) => (
              <span key={index} className="inline-flex max-w-full items-center gap-1">
                <ContactSeparator />

                <input
                  aria-label={`Label tautan ${index + 1}`}
                  data-cv-field={`contact-link-label-${index}`}
                  placeholder="GitHub"
                  maxLength={50}
                  value={item.label}
                  size={autoSize(item.label, 8)}
                  onChange={(event) => updateLink(index, { label: event.target.value })}
                  className={contactFieldClass}
                />

                <input
                  aria-label={`URL tautan ${index + 1}`}
                  data-cv-field={`contact-link-${index}`}
                  placeholder="https://github.com/you"
                  value={item.link}
                  size={autoSize(item.link, 19)}
                  onChange={(event) => updateLink(index, { link: event.target.value })}
                  className={contactFieldClass}
                />

                <RemoveButton label={`Hapus tautan ${index + 1}`} onClick={() => removeLink(index)} />
              </span>
            ))}

            {links.length < MAX_PROFILE_LINKS && (
              <AddButton onClick={addLink} className="min-h-6 px-2 py-0.5">
                <Plus className="size-3" aria-hidden="true" />
                Link
              </AddButton>
            )}
          </div>
        </section>

        <section className="space-y-1">
          <SectionHeading title="Summary" />

          <textarea
            aria-label="Ringkasan"
            data-cv-field="summary"
            placeholder="A 2-3 sentence professional summary highlighting your experience and strengths."
            rows={3}
            value={value.summary}
            onChange={(event) => updateSummary(event.target.value)}
            className={cn(fieldClass, 'resize-none text-sm')}
          />
        </section>

        <section className="space-y-1">
          <SectionHeading title="Experience" />

          {value.experience.length === 0 ? (
            <p className="text-muted-foreground text-sm">Belum ada pengalaman.</p>
          ) : (
            <div className="space-y-4">
              {value.experience.map((exp, index) => (
                <div key={`${exp.company}-${exp.title}-${index}`} className="min-w-0 space-y-1.5">
                  <div className="flex min-w-0 items-start justify-between gap-2">
                    <div className="grid min-w-0 grow grid-cols-2 gap-1">
                      <input
                        aria-label={`Jabatan ${index + 1}`}
                        data-cv-field={`exp-title-${index}`}
                        placeholder="Job title"
                        value={exp.title}
                        onChange={(event) => updateExperience(index, { ...exp, title: event.target.value })}
                        className={cn(fieldClass, 'text-sm font-bold')}
                      />

                      <input
                        aria-label={`Periode ${index + 1}`}
                        data-cv-field={`exp-period-${index}`}
                        placeholder="2020 - Present"
                        value={formatPeriod(exp.start, exp.end)}
                        onChange={(event) => {
                          const { start, end } = parsePeriod(event.target.value);

                          updateExperience(index, { ...exp, start: start || exp.start, end });
                        }}
                        className={cn(fieldClass, 'text-muted-foreground text-right text-xs')}
                      />

                      <input
                        aria-label={`Perusahaan ${index + 1}`}
                        data-cv-field={`exp-company-${index}`}
                        placeholder="Company"
                        value={exp.company}
                        onChange={(event) => updateExperience(index, { ...exp, company: event.target.value })}
                        className={cn(fieldClass, 'text-muted-foreground text-sm')}
                      />

                      <input
                        aria-label={`Lokasi perusahaan ${index + 1}`}
                        data-cv-field={`exp-location-${index}`}
                        placeholder="City, State"
                        value={exp.location}
                        onChange={(event) => updateExperience(index, { ...exp, location: event.target.value })}
                        className={cn(fieldClass, 'text-muted-foreground text-right text-xs')}
                      />
                    </div>

                    <RemoveButton
                      label={`Hapus pengalaman ${index + 1}`}
                      onClick={() => removeExperience(index)}
                      iconClassName="size-3.5"
                    />
                  </div>

                  <ul className="list-disc space-y-1 pl-4 print:space-y-0">
                    {(exp.bullets ?? []).map((bullet, bulletIndex) => (
                      <li key={bulletIndex} className="min-w-0 text-sm">
                        <div className="grid min-w-0 grid-cols-[minmax(0,1fr)_auto] items-start gap-1">
                          <textarea
                            aria-label={`Poin ${bulletIndex + 1} pengalaman ${index + 1}`}
                            data-cv-field={`exp-bullet-${index}-${bulletIndex}`}
                            placeholder="Accomplishment or responsibility: lead with a verb, add a result."
                            rows={1}
                            value={bullet}
                            onChange={(event) => updateBullet(index, bulletIndex, event.target.value)}
                            className="focus-visible:ring-primary/30 max-w-full min-w-0 resize-none overflow-hidden rounded-sm bg-transparent text-sm wrap-break-word whitespace-pre-wrap outline-none focus-visible:ring-2"
                          />

                          <RemoveButton
                            label={`Hapus poin ${bulletIndex + 1}`}
                            onClick={() => removeBullet(index, bulletIndex)}
                            className="mt-0.5 shrink-0"
                          />
                        </div>
                      </li>
                    ))}
                  </ul>

                  <AddButton onClick={() => addBullet(index)}>
                    <Plus className="size-3.5" aria-hidden="true" />
                    Add bullet
                  </AddButton>
                </div>
              ))}
            </div>
          )}

          <AddButton onClick={addExperience}>
            <Plus className="size-3.5" aria-hidden="true" />
            Add experience
          </AddButton>
        </section>

        <section className="space-y-1">
          <SectionHeading title="Education" />

          {prof.education.length === 0 ? (
            <p className="text-muted-foreground text-sm">Belum ada pendidikan.</p>
          ) : (
            <div className="space-y-3">
              {prof.education.map((edu, index) => (
                <div
                  key={`${edu.school}-${edu.degree}-${index}`}
                  className="flex items-start justify-between gap-2"
                >
                  <div className="grid grow grid-cols-2 gap-2">
                    <input
                      aria-label={`Gelar ${index + 1}`}
                      data-cv-field={`edu-degree-${index}`}
                      placeholder="Degree or program"
                      value={edu.degree}
                      onChange={(event) => updateEducation(index, { ...edu, degree: event.target.value })}
                      className={cn(fieldClass, 'text-sm font-bold')}
                    />

                    <input
                      aria-label={`Periode pendidikan ${index + 1}`}
                      data-cv-field={`edu-period-${index}`}
                      placeholder="2014 - 2018"
                      value={formatPeriod(edu.start, edu.end)}
                      onChange={(event) => {
                        const { start, end } = parsePeriod(event.target.value);

                        updateEducation(index, { ...edu, start: start || edu.start, end });
                      }}
                      className={cn(fieldClass, 'text-muted-foreground text-right text-xs')}
                    />

                    <input
                      aria-label={`Sekolah ${index + 1}`}
                      data-cv-field={`edu-school-${index}`}
                      placeholder="School or institution"
                      value={edu.school}
                      onChange={(event) => updateEducation(index, { ...edu, school: event.target.value })}
                      className={cn(fieldClass, 'text-sm')}
                    />

                    <input
                      aria-label={`Lokasi sekolah ${index + 1}`}
                      data-cv-field={`edu-location-${index}`}
                      placeholder="City, State"
                      value={edu.location ?? ''}
                      onChange={(event) => updateEducation(index, { ...edu, location: event.target.value })}
                      className={cn(fieldClass, 'text-muted-foreground text-right text-xs')}
                    />
                  </div>

                  <RemoveButton
                    label={`Hapus pendidikan ${index + 1}`}
                    onClick={() => removeEducation(index)}
                    iconClassName="size-3.5"
                  />
                </div>
              ))}
            </div>
          )}

          <AddButton onClick={addEducation}>
            <Plus className="size-3.5" aria-hidden="true" />
            Add education
          </AddButton>
        </section>

        <section className="space-y-1">
          <SectionHeading title="Skills" />

          <p data-testid="cv-skills-print" className="hidden text-sm print:block">
            {(value.skills ?? []).filter((skill) => skill.trim() !== '').join(', ')}
          </p>

          <div className="flex flex-wrap gap-2 print:hidden">
            {(value.skills ?? []).map((skill, index) => (
              <Badge key={index} variant="ghost" className="px-1 py-0">
                <input
                  aria-label={`Skill ${index + 1}`}
                  data-cv-field={`skill-${index}`}
                  placeholder="Skill"
                  value={skill}
                  onChange={(event) => updateSkill(index, event.target.value)}
                  size={autoSize(skill, 5)}
                  className="focus-visible:ring-primary/30 field-sizing-content w-auto max-w-min bg-transparent text-sm font-normal outline-none focus-visible:ring-2"
                />

                <RemoveButton label={`Hapus skill ${index + 1}`} onClick={() => removeSkill(index)} />
              </Badge>
            ))}

            <AddButton onClick={addSkill}>
              <Plus className="size-3.5" aria-hidden="true" />
              Add skill
            </AddButton>
          </div>
        </section>
      </div>
    </div>
  );
};
