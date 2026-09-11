import { getErrorMessage, httpClient, isHttpError } from '~/config/http-client';
import type { TopupMethod, TopupPackageId } from './schema';

export type CreateInvoiceInput = {
  userId: string;
  packageId: TopupPackageId;
  method: TopupMethod;
  amountIdr: number;
  credits: number;
};

export type CreateInvoiceResult = {
  paymentId: string;
  orderId: string;
  amount: number;
  fee?: number;
  netAmount?: number;
  paymentUrl: string;
  qrPayload?: string;
  status: string;
  expiresAt?: string;
};

type SumopodCreateResponse = {
  payment_id: string;
  order_id: string;
  amount: number;
  fee?: number;
  net_amount?: number;
  payment_link_url: string;
  status: string;
  expires_at?: string;
};

const BASE_URL = () => process.env.SUMOPOD_PAYMENT_URL ?? 'https://api-pay-sandbox.sumopod.com/api/v1/payments';
const API_KEY = () => process.env.SUMOPOD_PAYMENT_API_KEY ?? '';

const PAYMENT_METHOD_CODE: Record<TopupMethod, string> = {
  qris: 'QRIS',
};

export const buildOrderId = (userId: string, packageId: TopupPackageId): string => {
  const short = userId.replace(/-/g, '').slice(0, 8);

  return `BIDIQ-${packageId.toUpperCase()}-${short}-${Date.now()}`;
};

export const createSandboxInvoice = async (input: CreateInvoiceInput): Promise<CreateInvoiceResult> => {
  const orderId = buildOrderId(input.userId, input.packageId);

  let data: SumopodCreateResponse;

  try {
    data = await httpClient.post<SumopodCreateResponse>(
      BASE_URL(),
      {
        order_id: orderId,
        amount: input.amountIdr,
        currency: 'IDR',
        expires_in_hours: 24,
        payment_method_type_code: PAYMENT_METHOD_CODE[input.method],
      },
      {
        headers: { 'X-Api-Key': API_KEY() },
      }
    );
  } catch (error) {
    const detail = isHttpError(error) ? error.status : getErrorMessage(error);

    throw new Error(`SumoPod create payment failed (${detail})`);
  }

  return {
    paymentId: data.payment_id,
    orderId: data.order_id,
    amount: data.amount,
    fee: data.fee,
    netAmount: data.net_amount,
    paymentUrl: data.payment_link_url,
    qrPayload: input.method === 'qris' ? data.payment_link_url : undefined,
    status: data.status,
    expiresAt: data.expires_at,
  };
};
