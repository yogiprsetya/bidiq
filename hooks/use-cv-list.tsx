'use client';

import { useState } from 'react';
import useSWR from 'swr';
import { httpClient, swrEnvelopeFetcher, type ApiEnvelope } from '~/config/http-client';
import type { Cv } from '~/db/schema';
import type { CvStatus } from '~/schema';

type Filter = {
  limit?: number;
  /** Starting page. Later page changes go through the returned `goToPage`. */
  initialPage?: number;
};

type CvListData = {
  cvs: Cv[];
};

// Page 1 is the default, so it is left out of the query string to keep the
// dashboard's fixed-limit key (`/api/cv?limit=3`) unchanged.
const buildKey = (limit?: number, page?: number) => {
  const params = new URLSearchParams();

  if (limit) params.set('limit', String(limit));
  if (page && page > 1) params.set('page', String(page));

  const query = params.toString();

  return query ? `/api/cv?${query}` : '/api/cv';
};

export const useCvList = (filter: Filter = {}) => {
  const { limit, initialPage } = filter;
  const [page, setPage] = useState(initialPage ?? 1);
  const { data, error, isLoading, isValidating, mutate } = useSWR<ApiEnvelope<CvListData>>(
    buildKey(limit, page),
    swrEnvelopeFetcher,
    // Keeps the current page on screen while the next one loads, instead of
    // falling back to the page-level skeleton.
    { keepPreviousData: true }
  );

  const cvs = data?.data.cvs ?? [];

  const goToPage = (next: number) => {
    if (next < 1) return;

    setPage(next);
  };

  const updateStatus = async (id: string, status: CvStatus) => {
    const optimisticData = {
      data: { cvs: cvs.map((cv) => (cv.id === id ? { ...cv, status } : cv)) },
      ...(data?.meta ? { meta: data.meta } : {}),
    };

    return mutate(
      async (current) => {
        const result = await httpClient.patch<{ cv: Cv }>(`/api/cv/${id}`, { status });
        const base = current?.data.cvs ?? cvs;

        // Preserve `meta` so the page controls survive revalidation.
        return { ...current, data: { cvs: base.map((cv) => (cv.id === id ? result.cv : cv)) } };
      },
      {
        optimisticData,
        rollbackOnError: true,
        revalidate: true,
      }
    );
  };

  return {
    cvs,
    error,
    isLoading,
    // `isLoading` stays false between pages because `keepPreviousData` keeps the
    // old rows on screen. `isValidating` is what tells the page a fetch is in
    // flight, so it can lock the controls while the content is stale.
    isValidating,
    mutate,
    updateStatus,
    page,
    hasNext: data?.meta?.pagination?.hasNext ?? false,
    goToPage,
  };
};
