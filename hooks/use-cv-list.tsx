'use client';

import { useState } from 'react';
import useSWR from 'swr';
import { httpClient, swrEnvelopeFetcher, type ApiEnvelope } from '~/config/http-client';
import type { Cv } from '~/db/schema';
import type { CvStatus } from '~/schema';
import { buildCollectionKey, readPageMeta, type CollectionFilter } from '~/utils/collection-page';

type CvListData = {
  cvs: Cv[];
};

export const useCvList = (filter: CollectionFilter = {}) => {
  const { limit, initialPage } = filter;
  const [page, setPage] = useState(initialPage ?? 1);
  const { data, error, isLoading, isValidating, mutate } = useSWR<ApiEnvelope<CvListData>>(
    buildCollectionKey('/api/cv', { limit, page }),
    swrEnvelopeFetcher,
    // Keeps the current page on screen while the next one loads, instead of
    // falling back to the page-level skeleton.
    { keepPreviousData: true }
  );

  const cvs = data?.data.cvs ?? [];
  const { page: serverPage, hasNext } = readPageMeta(data?.meta);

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
    // The server's page, not the requested one, so the page label always
    // describes the rows currently rendered.
    page: serverPage ?? page,
    hasNext,
    goToPage,
  };
};
