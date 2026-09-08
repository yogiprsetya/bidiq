'use client';

import useSWR from 'swr';
import { swrFetcher } from '~/config/http-client';
import type { Profile } from '~/db/schema';
import type { ProfileInput } from '~/schema';

export const useProfile = () => {
  const { data, error, isLoading, mutate } = useSWR<{ profile: Profile | null }>('/api/profile', swrFetcher);

  return { profile: data?.profile ?? null, error, isLoading, mutate };
};

export type UpsertProfileResult =
  { success: true; profile: Profile } | { success: false; error: string; fieldErrors?: Record<string, string> };

export const upsertProfile = async (input: ProfileInput): Promise<UpsertProfileResult> => {
  const response = await fetch('/api/profile', {
    method: 'PUT',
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

  return { success: true, profile: body.data.profile };
};
