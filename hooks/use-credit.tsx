'use client';

import useSWR from 'swr';
import { swrFetcher } from '~/config/http-client';
import { TOPUP_PACKAGES, type TopupMethod, type TopupPackageId } from '~/utils/payment/schema';

export type CreditHistoryEntry = {
  id: string;
  delta: number;
  reason: string;
  refType?: string | null;
  refId?: string | null;
  createdAt: string;
};

export type CreditData = {
  balance: number;
  history: CreditHistoryEntry[];
};

export type CreditPackage = {
  id: TopupPackageId;
  credits: number;
  amountIdr: number;
  label: string;
};

export const CREDIT_PACKAGES: CreditPackage[] = (
  Object.entries(TOPUP_PACKAGES) as [TopupPackageId, { credits: number; amountIdr: number; label: string }][]
).map(([id, pkg]) => ({
  id,
  credits: pkg.credits,
  amountIdr: pkg.amountIdr,
  label: pkg.label,
}));

export const useCredit = () => {
  const { data, error, isLoading, mutate } = useSWR<{ credit: CreditData | null }>('/api/credit', swrFetcher);

  const credit = data?.credit ?? null;

  return {
    credit,
    balance: credit?.balance ?? 0,
    history: credit?.history ?? [],
    error,
    isLoading,
    mutate,
  };
};

export type CreateTopupInput = {
  packageId: TopupPackageId;
  method: TopupMethod;
};

export type CreateTopupResult =
  { success: true; topup: unknown } | { success: false; error: string; fieldErrors?: Record<string, string> };

export const createTopup = async (input: CreateTopupInput): Promise<CreateTopupResult> => {
  const response = await fetch('/api/billing/topup', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(input),
  });

  const body = await response.json().catch(() => ({}));

  if (!response.ok) {
    return {
      success: false,
      error: body.error?.message || 'Request failed',
      fieldErrors: body.error?.details?.fieldErrors,
    };
  }

  return { success: true, topup: body.data.topup ?? body.data };
};
