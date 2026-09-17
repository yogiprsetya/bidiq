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
import { buildCollectionKey, readPageMeta, type CollectionFilter } from '~/utils/collection-page';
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

export const useCreditHistory = (filter: CollectionFilter = {}) => {
  const { limit, initialPage } = filter;
  const [page, setPage] = useState(initialPage ?? 1);
  const { mutate: mutateKey } = useSWRConfig();
  const { data, error, isLoading, isValidating, mutate } = useSWR<ApiEnvelope<CreditHistoryData>>(
    buildCollectionKey('/api/credit/history', { limit, page }),
    swrEnvelopeFetcher,
    // Keeps the current page on screen while the next one loads, instead of
    // falling back to the page-level skeleton.
    { keepPreviousData: true }
  );

  const { page: serverPage, hasNext } = readPageMeta(data?.meta);

  const goToPage = (next: number) => {
    if (next < 1) return;

    setPage(next);
  };

  /**
   * Returns to page 1 and revalidates it. Revalidating the page-1 key directly
   * (rather than the bound `mutate`, which targets whichever page is on screen)
   * is what makes a just-created ledger entry visible after a topup from a
   * later page. Requires the page-1 key to have been fetched at least once,
   * which holds for every caller that mounts at page 1.
   */
  const refreshFirstPage = async () => {
    setPage(1);

    return mutateKey(buildCollectionKey('/api/credit/history', { limit, page: 1 }));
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
    // The server's page, not the requested one, so the page label always
    // describes the rows currently rendered.
    page: serverPage ?? page,
    hasNext,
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
