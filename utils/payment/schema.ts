import { z } from 'zod';

// Methods a client may request from `POST /api/topup`. Deliberately narrower than
// `topupStoredMethodEnum`: the gateway only speaks QRIS, so what a client may ask for and what
// the `topups.method` column may store are two different vocabularies. Adding a value here
// would make the public endpoint accept a method the gateway cannot create.
export const topupMethodEnum = z.enum(['qris']);

export const topupPackageEnum = z.enum(['freshgrad', 'junior', 'senior']);

// What the `topups.method` column may store — a superset of the requestable methods. A bonus
// grant has no payment channel, so it is recorded as 'manual'.
export const topupStoredMethodEnum = z.enum(['qris', 'manual']);

// Where a topup's credits came from: a paid gateway topup, or a granted bonus. Mirrors the
// `topups.source` column and its `'topup'` default in `db/schema.ts`.
export const topupSourceEnum = z.enum(['topup', 'bonus']);

/** Source for every topup created by the paid QRIS flow. */
export const DEFAULT_TOPUP_SOURCE: TopupSource = 'topup';

/** Source for a granted bonus, written by `grantBonus` (`utils/credit/grant-bonus.ts`). */
export const BONUS_TOPUP_SOURCE: TopupSource = 'bonus';

/** Method recorded for a bonus: granted by a human, not through the gateway. */
export const BONUS_TOPUP_METHOD: TopupStoredMethod = 'manual';

export const topupRequestSchema = z.object({
  packageId: topupPackageEnum,
  method: topupMethodEnum,
});

export const TOPUP_PACKAGES = {
  freshgrad: { credits: 5, amountIdr: 25000, label: 'Freshgrad' },
  junior: { credits: 12, amountIdr: 50000, label: 'Junior' },
  senior: { credits: 30, amountIdr: 90000, label: 'Senior' },
} as const;

// Pinned to `.docs/knowledge/payment-gateway.md` §4: the gateway only sends
// `payment.completed` for successful payments, with `data.status: "completed"`.
// Do not add aliases without a documented source — every entry here widens the
// set of payloads that trigger crediting.
const COMPLETED_EVENTS = ['payment.completed'];

const COMPLETED_STATUSES = ['completed'];

const TEST_EVENTS = ['payment.test', 'test', 'ping'];

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

const pickFirst = (...values: unknown[]): unknown => values.find((v) => v !== undefined && v !== null && v !== '');

const findEventType = (body: Record<string, unknown>): unknown => {
  const rawData = isRecord(body.data) ? body.data : null;

  return pickFirst(body.event_type, body.type, body.event, rawData?.event_type);
};

const toCanonicalWebhook = (body: unknown): unknown => {
  if (!isRecord(body)) return body;

  const rawData = isRecord(body.data) ? body.data : body;

  const eventType = findEventType(body) ?? 'payment.unknown';

  const data = {
    ...rawData,
    payment_id: pickFirst(rawData.payment_id, rawData.paymentId, rawData.paymentID, rawData.id),
    order_id: pickFirst(
      rawData.order_id,
      rawData.orderId,
      rawData.orderID,
      rawData.invoice_id,
      rawData.invoiceId,
      body.order_id,
      body.orderId
    ),
    amount: pickFirst(rawData.amount, rawData.total, rawData.gross_amount),
    status: pickFirst(rawData.status, rawData.payment_status, rawData.transaction_status, body.status),
    payment_method: pickFirst(rawData.payment_method, rawData.paymentMethod, rawData.method),
    completed_at: pickFirst(rawData.completed_at, rawData.completedAt, rawData.paid_at, rawData.paidAt),
  };

  return { ...body, event_type: eventType, data };
};

export const webhookDataSchema = z
  .object({
    payment_id: z.string().min(1).optional(),
    order_id: z.string().min(1),
    amount: z.coerce.number().int().positive().optional(),
    fee: z.coerce.number().int().nonnegative().optional(),
    net_amount: z.coerce.number().int().nonnegative().optional(),
    status: z.string().min(1),
    payment_method: z.string().min(1).optional(),
    completed_at: z.string().optional(),
  })
  .passthrough();

export const extractEventType = (body: unknown): string | null => {
  if (!isRecord(body)) return null;

  const candidate = findEventType(body);

  return typeof candidate === 'string' && candidate.length > 0 ? candidate : null;
};

export const webhookEventSchema = z.preprocess(
  toCanonicalWebhook,
  z
    .object({
      event_type: z.string().min(1),
      data: webhookDataSchema,
    })
    .passthrough()
);

export const isTestEvent = (eventType: string | null | undefined): boolean =>
  typeof eventType === 'string' && TEST_EVENTS.includes(eventType.toLowerCase());

export const isCompletedEvent = (eventType: string, status: string): boolean => {
  if (!COMPLETED_EVENTS.includes(eventType.toLowerCase())) return false;

  return COMPLETED_STATUSES.includes(status.toLowerCase());
};

export type TopupMethod = z.infer<typeof topupMethodEnum>;
export type TopupPackageId = z.infer<typeof topupPackageEnum>;
export type TopupStoredMethod = z.infer<typeof topupStoredMethodEnum>;
export type TopupSource = z.infer<typeof topupSourceEnum>;
export type TopupRequestInput = z.input<typeof topupRequestSchema>;
export type TopupRequestParsed = z.output<typeof topupRequestSchema>;
export type WebhookEvent = z.output<typeof webhookEventSchema>;
