'use client';

import { useState } from 'react';
import useSWR, { useSWRConfig } from 'swr';
import {
  httpClient,
  swrEnvelopeFetcher,
  swrFetcher,
  toActionFailure,
  type ApiEnvelope,
  type FieldErrors,
} from '~/config/http-client';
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

type HistoryFilter = {
  limit?: number;
  /** Starting page. Later page changes go through the returned `goToPage`. */
  initialPage?: number;
};

// Page 1 is the default, so it is left out of the query string to keep the
// unfiltered key (`/api/credit/history`) unchanged.
const buildHistoryKey = (limit?: number, page?: number) => {
  const params = new URLSearchParams();

  if (limit) params.set('limit', String(limit));
  if (page && page > 1) params.set('page', String(page));

  const query = params.toString();

  return query ? `/api/credit/history?${query}` : '/api/credit/history';
};

export const useCreditHistory = (filter: HistoryFilter = {}) => {
  const { limit, initialPage } = filter;
  const [page, setPage] = useState(initialPage ?? 1);
  const { mutate: mutateKey } = useSWRConfig();
  const { data, error, isLoading, isValidating, mutate } = useSWR<ApiEnvelope<CreditHistoryData>>(
    buildHistoryKey(limit, page),
    swrEnvelopeFetcher,
    // Keeps the current page on screen while the next one loads, instead of
    // falling back to the page-level skeleton.
    { keepPreviousData: true }
  );

  const goToPage = (next: number) => {
    if (next < 1) return;

    setPage(next);
  };

  /**
   * Returns to page 1 and revalidates it. Revalidating the page-1 key directly
   * (rather than the bound `mutate`, which targets whichever page is on screen)
   * is what makes a just-created ledger entry visible after a topup from a
   * later page.
   */
  const refreshFirstPage = async () => {
    setPage(1);

    return mutateKey(buildHistoryKey(limit, 1));
  };

  return {
    history: data?.data.history ?? [],
    error,
    isLoading,
    // `isLoading` stays false between pages because `keepPreviousData` keeps the
    // old rows on screen. `isValidating` is what tells the page a fetch is in
    // flight, so it can lock the controls while the content is stale.
    isValidating,
    mutate,
    page,
    hasNext: data?.meta?.pagination?.hasNext ?? false,
    goToPage,
    refreshFirstPage,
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
