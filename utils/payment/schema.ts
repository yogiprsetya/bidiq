import { z } from 'zod';

export const topupMethodEnum = z.enum(['qris']);

export const topupPackageEnum = z.enum(['freshgrad', 'junior', 'senior']);

export const topupRequestSchema = z.object({
  packageId: topupPackageEnum,
  method: topupMethodEnum,
});

export const TOPUP_PACKAGES = {
  freshgrad: { credits: 5, amountIdr: 25000, label: 'Freshgrad' },
  junior: { credits: 12, amountIdr: 50000, label: 'Junior' },
  senior: { credits: 30, amountIdr: 90000, label: 'Senior' },
} as const;

export const webhookEventSchema = z.object({
  event_type: z.enum(['payment.completed', 'payment.failed', 'payment.expired', 'payment.test']),
  data: z.object({
    payment_id: z.string().min(1),
    order_id: z.string().min(1),
    amount: z.number().int().positive(),
    fee: z.number().int().nonnegative().optional(),
    net_amount: z.number().int().nonnegative().optional(),
    status: z.string().min(1),
    payment_method: z.string().min(1).optional(),
    completed_at: z.string().datetime().optional(),
  }),
});

export type TopupMethod = z.infer<typeof topupMethodEnum>;
export type TopupPackageId = z.infer<typeof topupPackageEnum>;
export type TopupRequestInput = z.input<typeof topupRequestSchema>;
export type TopupRequestParsed = z.output<typeof topupRequestSchema>;
export type WebhookEvent = z.output<typeof webhookEventSchema>;
