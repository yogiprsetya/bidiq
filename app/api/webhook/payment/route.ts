import { and, eq } from 'drizzle-orm';
import { db } from '~/config/db';
import { creditLedgerTable, topupsTable } from '~/db/schema';
import { zodFieldErrors } from '~/schema';
import {
  badRequestResponse,
  errorResponse,
  notFoundResponse,
  resourceResponse,
  validationErrorResponse,
} from '~/utils/api-response';
import { extractEventType, isCompletedEvent, isTestEvent, webhookEventSchema } from '~/utils/payment/schema';
import { verifyWebhookRequest } from '~/utils/payment/verify';

const MAX_WEBHOOK_BODY_CHARS = 64 * 1024;

export const POST = async (request: Request) => {
  const rawBody = await request.text();

  if (rawBody.length > MAX_WEBHOOK_BODY_CHARS) return badRequestResponse('Webhook payload too large');

  const verified = verifyWebhookRequest(
    {
      svixId: request.headers.get('svix-id'),
      svixTimestamp: request.headers.get('svix-timestamp'),
      svixSignature: request.headers.get('svix-signature'),
      webhookToken: request.headers.get('x-webhook-token'),
    },
    rawBody
  );

  if (!verified) return errorResponse('Invalid webhook signature', 401);

  let body: unknown;

  try {
    body = rawBody ? JSON.parse(rawBody) : {};
  } catch {
    return badRequestResponse('Invalid JSON body');
  }

  const earlyEventType = extractEventType(body);

  if (isTestEvent(earlyEventType)) {
    return resourceResponse('webhook', { received: true, eventType: earlyEventType });
  }

  const parsed = webhookEventSchema.safeParse(body);

  if (!parsed.success) return validationErrorResponse('Invalid webhook payload', zodFieldErrors(parsed.error));

  const { event_type: eventType, data } = parsed.data;

  if (!isCompletedEvent(eventType, data.status)) return resourceResponse('webhook', { received: true, eventType });

  // The gateway always sends `amount` on a completed payment, so a missing one means we could
  // not map the payload field. Crediting here would hand out credits for an unverified amount.
  if (data.amount === undefined)
    return validationErrorResponse('Webhook amount is required to credit a topup', { amount: 'Required' });

  const rows = await db.select().from(topupsTable).where(eq(topupsTable.invoiceId, data.order_id));
  const topup = rows[0];

  if (!topup) return notFoundResponse('Topup not found');

  if (data.amount !== topup.amountIdr)
    return validationErrorResponse('Webhook amount does not match topup', {
      amount: `Expected ${topup.amountIdr}, received ${data.amount}`,
    });

  if (topup.status === 'paid') return resourceResponse('topup', topup);

  const updated = await db.transaction(async (tx) => {
    const [paid] = await tx
      .update(topupsTable)
      .set({ status: 'paid', paidAt: new Date(), updatedAt: new Date() })
      .where(and(eq(topupsTable.id, topup.id), eq(topupsTable.status, 'pending')))
      .returning();

    if (!paid) return null;

    await tx.insert(creditLedgerTable).values({
      userId: topup.userId,
      delta: topup.credits,
      reason: 'topup',
      refType: 'topup',
      refId: topup.id,
    });

    return paid;
  });

  if (!updated) return resourceResponse('topup', { ...topup, status: 'paid' as const });

  return resourceResponse('topup', updated);
};
