'use client';

import useSWR from 'swr';
import { httpClient, swrFetcher } from '~/config/http-client';
import type { Cv } from '~/db/schema';
import type { CvStatus } from '~/schema';

type Filter = {
  limit?: number;
};

export const useCvList = (filter: Filter = {}) => {
  const { limit } = filter;
  const key = limit ? `/api/cv?limit=${limit}` : '/api/cv';
  const { data, error, isLoading, mutate } = useSWR<{ cvs: Cv[] }>(key, swrFetcher);

  const updateStatus = async (id: string, status: CvStatus) => {
    const optimisticData = { cvs: (data?.cvs ?? []).map((cv) => (cv.id === id ? { ...cv, status } : cv)) };

    return mutate(
      async (current) => {
        const result = await httpClient.patch<{ cv: Cv }>(`/api/cv/${id}`, { status });
        const base = current?.cvs ?? data?.cvs ?? [];

        return { cvs: base.map((cv) => (cv.id === id ? result.cv : cv)) };
      },
      {
        optimisticData,
        rollbackOnError: true,
        revalidate: true,
      }
    );
  };

  return {
    cvs: data?.cvs ?? [],
    error,
    isLoading,
    mutate,
    updateStatus,
  };
};
