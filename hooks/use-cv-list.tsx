'use client';

import useSWR from 'swr';
import { swrFetcher } from '~/config/http-client';
import type { Cv } from '~/db/schema';

export const useCvList = () => {
  const { data, error, isLoading, mutate } = useSWR<{ cvs: Cv[] }>('/api/cv', swrFetcher);

  return {
    cvs: data?.cvs ?? [],
    error,
    isLoading,
    mutate,
  };
};
