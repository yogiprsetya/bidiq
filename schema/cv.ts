import { z } from 'zod';

export const cvStatusEnum = z.enum(['draft', 'generated', 'applied', 'interview', 'reject', 'ghosting']);

export const cvPatchSchema = z.object({
  status: cvStatusEnum,
});

export type CvStatus = z.infer<typeof cvStatusEnum>;
export type CvPatchInput = z.input<typeof cvPatchSchema>;
export type CvPatchParsed = z.output<typeof cvPatchSchema>;
