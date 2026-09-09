import { z } from 'zod';

export const cvStatusEnum = z.enum(['draft', 'generated', 'applied', 'interview', 'reject', 'ghosting']);

export const cvCreateSchema = z.object({
  jobTitle: z.string().min(1, 'Job title is required').max(255),
  company: z.string().min(1, 'Company is required').max(255),
  jobLink: z.string().url('Invalid URL').max(2048).optional(),
  jobRequirement: z.string().min(1, 'Job requirement is required').max(10000),
});

export const cvPatchSchema = z.object({
  status: cvStatusEnum,
});

export type CvStatus = z.infer<typeof cvStatusEnum>;
export type CvCreateInput = z.input<typeof cvCreateSchema>;
export type CvCreateParsed = z.output<typeof cvCreateSchema>;
export type CvPatchInput = z.input<typeof cvPatchSchema>;
export type CvPatchParsed = z.output<typeof cvPatchSchema>;
