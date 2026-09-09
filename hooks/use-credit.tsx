'use client';

import useSWR from 'swr';
import { swrFetcher } from '~/config/http-client';

export type CreditHistoryEntry = {
  id: number;
  delta: number;
  reason: string;
  refType?: string | null;
  refId?: number | null;
  createdAt: string;
};

export type CreditData = {
  balance: number;
  history: CreditHistoryEntry[];
};

export type CreditPackage = {
  id: string;
  credits: number;
  amountIdr: number;
  label: string;
};

export const CREDIT_PACKAGES: CreditPackage[] = [
  {
    id: 'starter',
    credits: 6,
    amountIdr: 25000,
    label: 'Starter',
  },
  {
    id: 'pro',
    credits: 15,
    amountIdr: 50000,
    label: 'Pro',
  },
  {
    id: 'team',
    credits: 30,
    amountIdr: 90000,
    label: 'Team',
  },
];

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
  packageId: string;
  method: 'qris' | 'va' | 'ewallet';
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
