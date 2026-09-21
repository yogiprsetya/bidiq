import { db } from '~/config/db';
import { topupsTable } from '~/db/schema';
import { zodFieldErrors } from '~/schema';
import {
  errorResponse,
  resourceResponse,
  unauthorizedResponse,
  validationErrorResponse,
} from '~/utils/api-response';
import { parseJsonBody } from '~/utils/parse-json-body';
import { createSandboxInvoice } from '~/utils/payment/client';
import { DEFAULT_TOPUP_SOURCE, TOPUP_PACKAGES, topupRequestSchema } from '~/utils/payment/schema';
import { getSessionUserId } from '~/utils/server-auth';

export const POST = async (request: Request) => {
  const userId = await getSessionUserId();

  if (!userId) return unauthorizedResponse();

  const parsedBody = await parseJsonBody(request);

  if ('error' in parsedBody) return parsedBody.error;

  const parsed = topupRequestSchema.safeParse(parsedBody.body);

  if (!parsed.success) return validationErrorResponse('Invalid topup data', zodFieldErrors(parsed.error));

  const pkg = TOPUP_PACKAGES[parsed.data.packageId];

  let invoice;

  try {
    invoice = await createSandboxInvoice({
      userId,
      packageId: parsed.data.packageId,
      method: parsed.data.method,
      amountIdr: pkg.amountIdr,
      credits: pkg.credits,
    });
  } catch (error) {
    return errorResponse(error instanceof Error ? error.message : 'Payment provider unavailable', 500);
  }

  const [topup] = await db
    .insert(topupsTable)
    .values({
      userId,
      invoiceId: invoice.orderId,
      amountIdr: pkg.amountIdr,
      credits: pkg.credits,
      method: parsed.data.method,
      source: DEFAULT_TOPUP_SOURCE,
      status: 'pending',
      paymentUrl: invoice.paymentUrl,
      qrPayload: invoice.qrPayload,
    })
    .returning();

  return resourceResponse('topup', topup, 201);
};
