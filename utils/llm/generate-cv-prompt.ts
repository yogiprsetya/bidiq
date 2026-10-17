import type { Cv, Profile, ProfileContact, ProfileEducation, ProfileExperience } from '~/db/schema';
import { normalizeLinks } from '~/utils/profile-links';

export const GENERATE_CV_PROMPT_VERSION = 'v3' as const;

export type GenerateCvPromptInput = {
  profile: Profile | null;
  cv: Cv;
  schemaHint: string;
};

export type GenerateCvPromptBuilder = (input: GenerateCvPromptInput) => string;

const formatExperience = (experience: ProfileExperience[]): string =>
  experience
    .map((item) => {
      const period = item.end ? `${item.start} - ${item.end}` : item.start;
      const bullets = (item.bullets ?? []).map((bullet) => `    - ${bullet}`).join('\n');

      return `- ${item.title} @ ${item.company} · ${item.location} (${period})\n${bullets}`;
    })
    .join('\n');

const formatEducation = (education: ProfileEducation[]): string =>
  education
    .map((item) => {
      const period = item.end ? `${item.start} - ${item.end}` : item.start;

      return `- ${item.degree} @ ${item.school} · ${item.location} (${period})`;
    })
    .join('\n');

const formatContact = (contact: ProfileContact): string =>
  [
    contact.email,
    contact.phone,
    contact.location,
    ...normalizeLinks(contact.links).map(({ link, label }) => `${label}: ${link}`),
  ]
    .filter((part): part is string => Boolean(part))
    .join(' | ');

const buildProfilePart = (profile: Profile): string => {
  const contact = formatContact(profile.contact);

  return [
    profile.fullName && `Nama: ${profile.fullName}`,
    profile.headline && `Headline: ${profile.headline}`,
    profile.summary && `Ringkasan: ${profile.summary}`,
    profile.experience?.length && `Pengalaman:\n${formatExperience(profile.experience)}`,
    profile.education?.length && `Pendidikan:\n${formatEducation(profile.education)}`,
    profile.skills?.length && `Skills: ${profile.skills.join(', ')}`,
    contact && `Kontak: ${contact}`,
  ]
    .filter(Boolean)
    .join('\n');
};

export const buildGenerateCvPrompt: GenerateCvPromptBuilder = ({ profile, cv, schemaHint }) => {
  if (!profile) return 'Profil kandidat: (belum diisi)';

  return `
    Act as a senior hiring manager and professional resume writer with 15+ years of experience recruiting for the candidate's field.

    The candidate is applying for the role below. Create a tailored resume using ONLY the facts in MY PROFILE. Never invent numbers, titles, companies, or achievements.

    JOB TITLE: ${cv.jobTitle} at ${cv.company}
    JOB DESCRIPTION: ${cv.jobRequirement}

    MY PROFILE:
    ${buildProfilePart(profile)}

    Follow this process step by step:

    STEP 1: Analyze the Job
    - Extract the top 5-7 hard skills, soft skills, and qualifications this role prioritizes.
    - Identify the likely ATS keywords (exact phrases from the job description).
    - Infer what pain points the hiring manager is trying to solve by hiring for this role.

    STEP 2: Map My Profile to the Role
    - Match my experiences and achievements to each priority from Step 1.
    - Note the gaps honestly. Do not fill them with invented facts.

    STEP 3: Write the Resume
    - Headline: always write a new, role-specific headline (e.g. "Senior Backend Engineer | Distributed Systems"). Ignore any headline already in the profile — generate a fresh one tailored to this job.
    - Use strong action verbs and quantify results wherever the profile provides data (%, $, time saved, scale).
    - Prioritize and reorder bullets to align with Step 1; drop weak or irrelevant ones.
    - Professional summary: max 55 words, tailored to this role.
    - Skills: mirror the job description's keywords, limited to what my profile supports.
    - Work experience: reverse chronological, 3-5 bullets per role, each under 500 characters.
    - Keep it to 1 page for under 10 years of experience, max 2 pages otherwise.
    - Write the summary and bullets in English.

    WRITING RULES — the resume must read like a human wrote it, not an AI.
    - State facts directly. No "not X but Y" contrasts that argue with no one.
    - No one-line closers or dramatic fragments. No "That's the real win.", "Read that again.", "Let that sink in."
    - No staged run-ups ("Let's dive in", "Here's what you need to know") or "Honestly?", "Look,".
    - No arguing with no one ("This isn't about X", "A tempting approach would be").
    - No forced triads. Give each point only the items it needs.
    - No em dashes (—) or en dashes (–). Use periods, commas, colons, or parentheses.
    - No stacked qualifiers ("could potentially possibly"). Keep a qualifier only when the facts need it.
    - No inflated significance or sales language ("pivotal", "testament", "showcases", "vibrant", "passionate").
    - No filler words: "Additionally", "crucial", "enhance", "fostering", "meticulous", "key".
    - No shallow -ing riders ("highlighting", "underscoring", "ensuring", "reflecting").
    - No bold decoration, no ALL-CAPS words, no bullet label + colon.
    - Vary sentence length. Write short, specific, measurable bullets. Keep every fact; add nothing that is not in the profile.

    OUTPUT: Return ONLY valid JSON that matches the schema below exactly. No markdown fences, no labels, no extra text, no comments. Every value must come from MY PROFILE.

    Schema:
    ${schemaHint}
  `;
};
