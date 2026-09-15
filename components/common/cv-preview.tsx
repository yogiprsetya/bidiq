'use client';

import { Plus, X } from 'lucide-react';
import type { Profile } from '~/db/schema';
import type { CvGeneratedContentParsed } from '~/schema';
import { Badge } from '../ui/badge';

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
  'w-full bg-transparent outline-none focus-visible:ring-2 focus-visible:ring-[#1868db]/30 rounded-sm';

const sectionTitleClass = 'text-[11px] font-bold tracking-[0.12em] text-[#292a2e] uppercase';

const addButtonClass =
  'cv-no-print inline-flex min-h-9 items-center gap-1.5 rounded-full border border-dashed border-[#9ca3af] px-3 py-1.5 text-xs font-medium text-[#6c6f77] hover:border-[#1868db] hover:text-[#1868db]';

const removeButtonClass =
  'cv-no-print inline-flex size-6 shrink-0 items-center justify-center rounded-full text-[#9ca3af] hover:bg-[#e9f2fe] hover:text-[#1868db]';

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
    const next = [...value.experience];

    next[index] = experience;
    onChange({ ...value, experience: next });
  };

  const addExperience = () => {
    onChange({
      ...value,
      experience: [...value.experience, { company: '', title: '', start: '', bullets: [] }],
    });
  };

  const removeExperience = (index: number) => {
    onChange({ ...value, experience: value.experience.filter((_, i) => i !== index) });
  };

  const updateBullet = (expIndex: number, bulletIndex: number, bullet: string) => {
    const exp = value.experience[expIndex];

    if (!exp) return;

    const bullets = [...(exp.bullets ?? [])];

    bullets[bulletIndex] = bullet;
    updateExperience(expIndex, { ...exp, bullets });
  };

  const addBullet = (expIndex: number) => {
    const exp = value.experience[expIndex];

    if (!exp) return;

    updateExperience(expIndex, { ...exp, bullets: [...(exp.bullets ?? []), ''] });
  };

  const removeBullet = (expIndex: number, bulletIndex: number) => {
    const exp = value.experience[expIndex];

    if (!exp) return;

    updateExperience(expIndex, {
      ...exp,
      bullets: (exp.bullets ?? []).filter((_, i) => i !== bulletIndex),
    });
  };

  const updateSkill = (index: number, skill: string) => {
    const next = [...(value.skills ?? [])];

    next[index] = skill;
    onChange({ ...value, skills: next });
  };

  const addSkill = () => {
    onChange({ ...value, skills: [...(value.skills ?? []), ''] });
  };

  const removeSkill = (index: number) => {
    onChange({ ...value, skills: (value.skills ?? []).filter((_, i) => i !== index) });
  };

  const updateEducation = (index: number, education: EducationItem) => {
    const next = [...prof.education];

    next[index] = education;
    updateProfile({ education: next });
  };

  const addEducation = () => {
    updateProfile({ education: [...prof.education, { school: '', degree: '', start: '' }] });
  };

  const removeEducation = (index: number) => {
    updateProfile({ education: prof.education.filter((_, i) => i !== index) });
  };

  const updateLink = (index: number, link: string) => {
    const links = [...(prof.contact.links ?? [])];

    links[index] = link;
    updateContact({ links });
  };

  const addLink = () => {
    updateContact({ links: [...(prof.contact.links ?? []), ''] });
  };

  const removeLink = (index: number) => {
    updateContact({ links: (prof.contact.links ?? []).filter((_, i) => i !== index) });
  };

  return (
    <div data-testid="cv-preview" className="cv-preview mx-auto w-full">
      <div className="space-y-5 p-8">
        <section className="space-y-1">
          <input
            aria-label="Nama lengkap"
            data-cv-field="full-name"
            placeholder="Your Name"
            value={prof.fullName ?? ''}
            onChange={(event) => updateProfile({ fullName: event.target.value })}
            className={`${fieldClass} text-center text-[26px] leading-tight font-bold`}
          />

          <input
            aria-label="Judul profesional"
            data-cv-field="headline"
            placeholder="Your professional title"
            value={prof.headline ?? ''}
            onChange={(event) => updateProfile({ headline: event.target.value })}
            className={`${fieldClass} text-center text-sm text-[#6c6f77]`}
          />

          <div className="flex flex-wrap items-center justify-center gap-x-2 gap-y-1 pt-1 text-xs">
            <input
              aria-label="Email"
              data-cv-field="contact-email"
              placeholder="email@example.com"
              value={prof.contact.email ?? ''}
              onChange={(event) => updateContact({ email: event.target.value })}
              className="w-44 bg-transparent text-center outline-none focus-visible:ring-2 focus-visible:ring-[#1868db]/30"
            />

            <input
              aria-label="Telepon"
              data-cv-field="contact-phone"
              placeholder="(555) 555-5555"
              value={prof.contact.phone ?? ''}
              onChange={(event) => updateContact({ phone: event.target.value })}
              className="w-32 bg-transparent text-center outline-none focus-visible:ring-2 focus-visible:ring-[#1868db]/30"
            />

            <input
              aria-label="Lokasi"
              data-cv-field="contact-location"
              placeholder="City, State"
              value={prof.contact.location ?? ''}
              onChange={(event) => updateContact({ location: event.target.value })}
              className="w-32 bg-transparent text-center outline-none focus-visible:ring-2 focus-visible:ring-[#1868db]/30"
            />

            {(prof.contact.links ?? []).map((link, index) => (
              <span key={index} className="inline-flex items-center gap-1">
                <input
                  aria-label={`Tautan ${index + 1}`}
                  data-cv-field={`contact-link-${index}`}
                  placeholder={index === 0 ? 'yoursite.com' : 'linkedin.com/in/you'}
                  value={link}
                  onChange={(event) => updateLink(index, event.target.value)}
                  className="w-36 bg-transparent text-center outline-none focus-visible:ring-2 focus-visible:ring-[#1868db]/30"
                />

                <button
                  type="button"
                  aria-label={`Hapus tautan ${index + 1}`}
                  onClick={() => removeLink(index)}
                  className={removeButtonClass}
                >
                  <X className="size-3" aria-hidden="true" />
                </button>
              </span>
            ))}

            <button type="button" onClick={addLink} className={`${addButtonClass} !min-h-7 !px-2 !py-0.5`}>
              <Plus className="size-3" aria-hidden="true" />
              Link
            </button>
          </div>
        </section>

        <section className="space-y-2">
          <h3 className={sectionTitleClass}>Summary</h3>

          <div className="h-px bg-[#9ca3af]" />

          <textarea
            aria-label="Ringkasan"
            data-cv-field="summary"
            placeholder="A 2–3 sentence professional summary highlighting your experience and strengths."
            rows={3}
            value={value.summary}
            onChange={(event) => updateSummary(event.target.value)}
            className={`${fieldClass} resize-none text-sm leading-relaxed`}
          />
        </section>

        <section className="space-y-2">
          <h3 className={sectionTitleClass}>Experience</h3>

          <div className="h-px bg-[#9ca3af]" />

          {value.experience.length === 0 ? (
            <p className="text-muted-foreground text-sm">Belum ada pengalaman.</p>
          ) : (
            <div className="space-y-4">
              {value.experience.map((exp, index) => (
                <div key={`${exp.company}-${exp.title}-${index}`} className="space-y-1.5">
                  <div className="flex items-start justify-between gap-2">
                    <div className="grid grow grid-cols-2 gap-2">
                      <input
                        aria-label={`Jabatan ${index + 1}`}
                        data-cv-field={`exp-title-${index}`}
                        placeholder="Job title"
                        value={exp.title}
                        onChange={(event) => updateExperience(index, { ...exp, title: event.target.value })}
                        className={`${fieldClass} text-sm font-bold`}
                      />

                      <input
                        aria-label={`Periode ${index + 1}`}
                        data-cv-field={`exp-period-${index}`}
                        placeholder="2020 – Present"
                        value={[exp.start, exp.end].filter(Boolean).join(' – ')}
                        onChange={(event) => {
                          const [start, end] = event.target.value.split('–').map((part) => part.trim());

                          updateExperience(index, { ...exp, start: start || exp.start, end });
                        }}
                        className={`${fieldClass} text-right text-xs text-[#6c6f77]`}
                      />

                      <input
                        aria-label={`Perusahaan ${index + 1}`}
                        data-cv-field={`exp-company-${index}`}
                        placeholder="Company"
                        value={exp.company}
                        onChange={(event) => updateExperience(index, { ...exp, company: event.target.value })}
                        className={`${fieldClass} text-sm font-semibold`}
                      />

                      <input
                        aria-label={`Lokasi perusahaan ${index + 1}`}
                        data-cv-field={`exp-location-${index}`}
                        placeholder="City, State"
                        defaultValue=""
                        className={`${fieldClass} text-right text-xs text-[#6c6f77]`}
                      />
                    </div>

                    <button
                      type="button"
                      aria-label={`Hapus pengalaman ${index + 1}`}
                      onClick={() => removeExperience(index)}
                      className={removeButtonClass}
                    >
                      <X className="size-3.5" aria-hidden="true" />
                    </button>
                  </div>

                  <ul className="space-y-1.5">
                    {(exp.bullets ?? []).map((bullet, bulletIndex) => (
                      <li key={bulletIndex} className="flex items-start gap-2">
                        <span
                          aria-hidden="true"
                          className="mt-[7px] size-1.5 shrink-0 rounded-full bg-[#292a2e]"
                        />

                        <input
                          aria-label={`Poin ${bulletIndex + 1} pengalaman ${index + 1}`}
                          data-cv-field={`exp-bullet-${index}-${bulletIndex}`}
                          placeholder="Accomplishment or responsibility — lead with a verb, add a result."
                          value={bullet}
                          onChange={(event) => updateBullet(index, bulletIndex, event.target.value)}
                          className={`${fieldClass} grow text-sm leading-relaxed`}
                        />

                        <button
                          type="button"
                          aria-label={`Hapus poin ${bulletIndex + 1}`}
                          onClick={() => removeBullet(index, bulletIndex)}
                          className={removeButtonClass}
                        >
                          <X className="size-3" aria-hidden="true" />
                        </button>
                      </li>
                    ))}
                  </ul>

                  <button type="button" onClick={() => addBullet(index)} className={addButtonClass}>
                    <Plus className="size-3.5" aria-hidden="true" />
                    Add bullet
                  </button>
                </div>
              ))}
            </div>
          )}

          <button type="button" onClick={addExperience} className={addButtonClass}>
            <Plus className="size-3.5" aria-hidden="true" />
            Add experience
          </button>
        </section>

        <section className="space-y-2">
          <h3 className={sectionTitleClass}>Education</h3>

          <div className="h-px bg-[#9ca3af]" />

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
                      className={`${fieldClass} text-sm font-bold`}
                    />

                    <input
                      aria-label={`Periode pendidikan ${index + 1}`}
                      data-cv-field={`edu-period-${index}`}
                      placeholder="2014 – 2018"
                      value={[edu.start, edu.end].filter(Boolean).join(' – ')}
                      onChange={(event) => {
                        const [start, end] = event.target.value.split('–').map((part) => part.trim());

                        updateEducation(index, { ...edu, start: start || edu.start, end });
                      }}
                      className={`${fieldClass} text-right text-xs text-[#6c6f77]`}
                    />

                    <input
                      aria-label={`Sekolah ${index + 1}`}
                      data-cv-field={`edu-school-${index}`}
                      placeholder="School or institution"
                      value={edu.school}
                      onChange={(event) => updateEducation(index, { ...edu, school: event.target.value })}
                      className={`${fieldClass} text-sm`}
                    />

                    <input
                      aria-label={`Lokasi sekolah ${index + 1}`}
                      data-cv-field={`edu-location-${index}`}
                      placeholder="City, State"
                      defaultValue=""
                      className={`${fieldClass} text-right text-xs text-[#6c6f77]`}
                    />
                  </div>

                  <button
                    type="button"
                    aria-label={`Hapus pendidikan ${index + 1}`}
                    onClick={() => removeEducation(index)}
                    className={removeButtonClass}
                  >
                    <X className="size-3.5" aria-hidden="true" />
                  </button>
                </div>
              ))}
            </div>
          )}

          <button type="button" onClick={addEducation} className={addButtonClass}>
            <Plus className="size-3.5" aria-hidden="true" />
            Add education
          </button>
        </section>

        <section className="space-y-2">
          <h3 className={sectionTitleClass}>Skills</h3>

          <div className="h-px bg-[#9ca3af]" />

          <div className="flex flex-wrap gap-2">
            {(value.skills ?? []).map((skill, index) => (
              <Badge key={index} variant="ghost">
                <input
                  aria-label={`Skill ${index + 1}`}
                  data-cv-field={`skill-${index}`}
                  placeholder="Skill"
                  value={skill}
                  onChange={(event) => updateSkill(index, event.target.value)}
                  className="w-24 bg-transparent text-sm outline-none focus-visible:ring-2 focus-visible:ring-[#1868db]/30"
                />

                <button
                  type="button"
                  aria-label={`Hapus skill ${index + 1}`}
                  onClick={() => removeSkill(index)}
                  className={removeButtonClass}
                >
                  <X className="size-3" aria-hidden="true" />
                </button>
              </Badge>
            ))}

            <button type="button" onClick={addSkill} className={addButtonClass}>
              <Plus className="size-3.5" aria-hidden="true" />
              Add skill
            </button>
          </div>
        </section>
      </div>
    </div>
  );
};
