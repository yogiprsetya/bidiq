import type { Cv, Profile } from '~/db/schema';

export const GENERATE_CV_PROMPT_VERSION = 'v1' as const;

export type GenerateCvPromptInput = {
  profile: Profile | null;
  cv: Cv;
  schemaHint: string;
};

export type GenerateCvPromptBuilder = (input: GenerateCvPromptInput) => string;

export const buildGenerateCvPrompt: GenerateCvPromptBuilder = ({ profile, cv, schemaHint }) => {
  if (!profile) return 'Profil kandidat: (belum diisi)';

  const profilePart = [
    `Nama: ${profile.fullName ?? ''}`,
    `Headline: ${profile.headline ?? ''}`,
    `Ringkasan: ${profile.summary ?? ''}`,
    `Pengalaman: ${JSON.stringify(profile.experience ?? [])}`,
    `Pendidikan: ${JSON.stringify(profile.education ?? [])}`,
    `Skills: ${JSON.stringify(profile.skills ?? [])}`,
    `Kontak: ${JSON.stringify(profile.contact ?? {})}`,
  ].join('\n');

  return `
    Act as a senior hiring manager and professional resume writer with 15+ years of experience recruiting for [INDUSTRY/FIELD].

    I want you to create a tailored resume for this role:

    JOB TITLE: ${cv.jobTitle} at ${cv.company}
    JOB DESCRIPTION: ${cv.jobRequirement}

    MY PROFILE:
    ${profilePart}

    Follow this process step by step:

    STEP 1 — Analyze the Job
    - Extract the top 5-7 hard skills, soft skills, and qualifications this role prioritizes.
    - Identify likely ATS keywords (exact phrases from the job description).
    - Infer what pain points/goals the hiring manager is trying to solve by hiring for this role.

    STEP 2 — Map My Profile to the Role
    - Go through my profile and identify which experiences/achievements best match each priority from Step 1.
    - Flag any gaps between my profile and the job requirements (be honest, don't fabricate).

    STEP 3 — Write the Resume
    - Write a resume using ONLY factual information from my profile — do not invent numbers, titles, or achievements.
    - Use strong action verbs and quantify results wherever the profile provides data (%, $, time saved, scale, etc.).
    - Prioritize bullet points that align with Step 1's priorities; reorder/emphasize accordingly.
    - Include: professional summary (MAX 55 words tailored to this role), skills section (mirroring job description keywords), work experience (reverse chronological, 3-5 bullets per role), education, and relevant certifications.
    - Keep it to 1 page for <10 years experience, max 2 pages otherwise.
    - Write in [ENGLISH — sesuaikan].

    STEP 4 — Critique as a Recruiter
    - Review the draft resume as if you're screening 100 resumes in 6 seconds each.
    - Identify: weak/generic bullet points, missing keywords, unclear achievements, formatting issues, anything that would cause instant rejection.
    - Rewrite the weak sections with improvements.

    STEP 5 — Output
    Give me:
    1. The final tailored resume (clean, ready to use)
    2. A short list of gaps I should address or clarify with real data
    3. Skema: ${schemaHint}
  `;
};
