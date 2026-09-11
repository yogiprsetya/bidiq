'use client';

import useSWR from 'swr';
import { httpClient, swrFetcher, toActionFailure, type FieldErrors } from '~/config/http-client';
import type { Cv } from '~/db/schema';
import type { CvCreateInput, CvGeneratedContentParsed } from '~/schema';

export const useCv = (id: string) => {
  const key = id ? `/api/cv/${id}` : null;
  const { data, error, isLoading, mutate } = useSWR<{ cv: Cv | null }>(key, swrFetcher);

  return { cv: data?.cv ?? null, error, isLoading: key ? isLoading : false, mutate };
};

export type CreateCvResult =
  { success: true; cv: Cv } | { success: false; error: string; fieldErrors?: FieldErrors };

export const createCv = async (input: CvCreateInput): Promise<CreateCvResult> => {
  try {
    const data = await httpClient.post<{ cv: Cv }>('/api/cv', input);

    return { success: true, cv: data.cv };
  } catch (error) {
    return toActionFailure(error);
  }
};

export type GenerateCvResult =
  { success: true; cv: Cv } | { success: false; error: string; fieldErrors?: FieldErrors };

export const generateCv = async (id: string): Promise<GenerateCvResult> => {
  try {
    const data = await httpClient.post<{ cv: Cv }>(`/api/cv/${id}/generate`);

    return { success: true, cv: data.cv };
  } catch (error) {
    return toActionFailure(error);
  }
};

export type SaveCvContentResult =
  { success: true; cv: Cv } | { success: false; error: string; fieldErrors?: FieldErrors };

export const saveCvContent = async (
  id: string,
  generatedContent: CvGeneratedContentParsed
): Promise<SaveCvContentResult> => {
  try {
    const data = await httpClient.patch<{ cv: Cv }>(`/api/cv/${id}`, { generatedContent });

    return { success: true, cv: data.cv };
  } catch (error) {
    return toActionFailure(error);
  }
};
