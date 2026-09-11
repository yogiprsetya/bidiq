import { z } from 'zod';

export const cvStatusEnum = z.enum(['draft', 'generated', 'applied', 'interview', 'reject', 'ghosting']);

export const cvCreateSchema = z.object({
  jobTitle: z.string().min(1, 'Job title is required').max(255),
  company: z.string().min(1, 'Company is required').max(255),
  jobLink: z.string().url('Invalid URL').max(2048).optional(),
  jobRequirement: z.string().min(1, 'Job requirement is required').max(10000),
});

export const cvGeneratedContentSchema = z.object({
  summary: z.string().min(1).max(5000),
  experience: z
    .array(
      z.object({
        company: z.string().min(1).max(255),
        title: z.string().min(1).max(255),
        start: z.string().min(1).max(32),
        end: z.string().max(32).optional(),
        bullets: z.array(z.string().min(1).max(500)).max(20).default([]),
      })
    )
    .max(20)
    .default([]),
  skills: z.array(z.string().min(1).max(64)).max(50).default([]),
});

export const cvPatchSchema = z
  .object({
    status: cvStatusEnum.optional(),
    generatedContent: cvGeneratedContentSchema.optional(),
  })
  .refine((data) => data.status !== undefined || data.generatedContent !== undefined, {
    message: 'Either status or generatedContent is required',
  });

export const cvListQuerySchema = z.object({
  limit: z.coerce.number().int().min(1).max(50).optional(),
});

export type CvStatus = z.infer<typeof cvStatusEnum>;
export type CvListQuery = z.output<typeof cvListQuerySchema>;
export type CvCreateInput = z.input<typeof cvCreateSchema>;
export type CvCreateParsed = z.output<typeof cvCreateSchema>;
export type CvGeneratedContentInput = z.input<typeof cvGeneratedContentSchema>;
export type CvGeneratedContentParsed = z.output<typeof cvGeneratedContentSchema>;
export type CvPatchInput = z.input<typeof cvPatchSchema>;
export type CvPatchParsed = z.output<typeof cvPatchSchema>;
