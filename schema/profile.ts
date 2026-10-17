import { z } from 'zod';
import { MAX_LINK_LABEL_LENGTH, MAX_PROFILE_LINKS, upgradeLegacyLinks } from '~/utils/profile-links';

export const profileExperienceSchema = z.object({
  company: z.string().min(1, 'Company is required').max(255),
  title: z.string().min(1, 'Title is required').max(255),
  location: z.string().min(1, 'Location is required').max(255),
  start: z.string().min(1, 'Start is required').max(32),
  end: z.string().max(32).optional(),
  bullets: z.array(z.string().min(1).max(500)).max(20).default([]),
});

export const profileEducationSchema = z.object({
  school: z.string().min(1, 'School is required').max(255),
  degree: z.string().min(1, 'Degree is required').max(255),
  location: z.string().min(1, 'Location is required').max(255),
  start: z.string().min(1, 'Start is required').max(32),
  end: z.string().max(32).optional(),
});

export const profileLinkSchema = z.object({
  link: z
    .string()
    .trim()
    .url()
    .refine((value) => /^https?:\/\//i.test(value), 'Link must start with http(s)://'),
  label: z.string().trim().min(1, 'Label is required').max(MAX_LINK_LABEL_LENGTH),
});

export const profileContactSchema = z
  .object({
    email: z.string().email().optional(),
    phone: z.string().max(32).optional(),
    location: z.string().max(255).optional(),
    links: z.preprocess(upgradeLegacyLinks, z.array(profileLinkSchema).max(MAX_PROFILE_LINKS)).optional(),
  })
  .default({});

export const profileSchema = z.object({
  fullName: z.string().max(255).optional(),
  headline: z.string().max(255).optional(),
  summary: z.string().max(5000).optional(),
  experience: z.array(profileExperienceSchema).max(20).optional().default([]),
  education: z.array(profileEducationSchema).max(20).optional().default([]),
  skills: z.array(z.string().min(1).max(64)).max(50).optional().default([]),
  contact: profileContactSchema.optional().default({}),
});

export type ProfileInput = z.input<typeof profileSchema>;
export type ProfileParsed = z.output<typeof profileSchema>;
export type ProfileExperienceInput = z.input<typeof profileExperienceSchema>;
export type ProfileEducationInput = z.input<typeof profileEducationSchema>;
export type ProfileContactInput = z.input<typeof profileContactSchema>;
