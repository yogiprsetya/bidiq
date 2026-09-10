import { eq } from 'drizzle-orm';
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
import { webhookEventSchema } from '~/utils/payment/schema';
import { verifyWebhookRequest } from '~/utils/payment/verify';

export const POST = async (request: Request) => {
  const rawBody = await request.text();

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

  const parsed = webhookEventSchema.safeParse(body ?? {});

  if (!parsed.success) return validationErrorResponse('Invalid webhook payload', zodFieldErrors(parsed.error));

  const { event_type: eventType, data } = parsed.data;

  if (eventType === 'payment.test') return resourceResponse('webhook', { received: true, eventType });

  if (eventType !== 'payment.completed') return resourceResponse('webhook', { received: true, eventType });

  const rows = await db.select().from(topupsTable).where(eq(topupsTable.invoiceId, data.order_id));
  const topup = rows[0];

  if (!topup) return notFoundResponse('Topup not found');

  if (topup.status === 'paid') return resourceResponse('topup', topup);

  const updated = await db.transaction(async (tx) => {
    const [paid] = await tx
      .update(topupsTable)
      .set({ status: 'paid', paidAt: new Date(), updatedAt: new Date() })
      .where(eq(topupsTable.id, topup.id))
      .returning();

    await tx.insert(creditLedgerTable).values({
      userId: topup.userId,
      delta: topup.credits,
      reason: 'topup',
      refType: 'topup',
      refId: topup.id,
    });

    return paid ?? { ...topup, status: 'paid' as const };
  });

  return resourceResponse('topup', updated);
};
