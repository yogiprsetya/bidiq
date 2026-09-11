'use client';

import useSWR from 'swr';
import { httpClient, swrFetcher, toActionFailure, type FieldErrors } from '~/config/http-client';
import type { Profile } from '~/db/schema';
import type { ProfileInput } from '~/schema';

export const useProfile = () => {
  const { data, error, isLoading, mutate } = useSWR<{ profile: Profile | null }>('/api/profile', swrFetcher);

  return { profile: data?.profile ?? null, error, isLoading, mutate };
};

export type UpsertProfileResult =
  { success: true; profile: Profile } | { success: false; error: string; fieldErrors?: FieldErrors };

export const upsertProfile = async (input: ProfileInput): Promise<UpsertProfileResult> => {
  try {
    const data = await httpClient.put<{ profile: Profile }>('/api/profile', input);

    return { success: true, profile: data.profile };
  } catch (error) {
    return toActionFailure(error);
  }
};
