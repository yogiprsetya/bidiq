'use client';

import useSWR from 'swr';
import { httpClient, swrFetcher, toActionFailure, type FieldErrors } from '~/config/http-client';
import { TOPUP_PACKAGES, type TopupMethod, type TopupPackageId } from '~/utils/payment/schema';

export type CreditHistoryEntry = {
  id: string;
  delta: number;
  reason: string;
  refType?: string | null;
  refId?: string | null;
  createdAt: string;
};

export type CreditBalanceData = {
  balance: number;
};

export type CreditHistoryData = {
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
  const { data, error, isLoading, mutate } = useSWR<CreditBalanceData>('/api/credit', swrFetcher);

  return {
    balance: data?.balance ?? 0,
    error,
    isLoading,
    mutate,
  };
};

export const useCreditHistory = () => {
  const { data, error, isLoading, mutate } = useSWR<CreditHistoryData>('/api/credit/history', swrFetcher);

  return {
    history: data?.history ?? [],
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
  { success: true; topup: unknown } | { success: false; error: string; fieldErrors?: FieldErrors };

export const createTopup = async (input: CreateTopupInput): Promise<CreateTopupResult> => {
  try {
    const data = await httpClient.post<{ topup: unknown }>('/api/topup', input);

    return { success: true, topup: data.topup ?? data };
  } catch (error) {
    return toActionFailure(error);
  }
};
