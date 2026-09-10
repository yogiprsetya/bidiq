'use client';

import useSWR from 'swr';
import { swrFetcher } from '~/config/http-client';
import type { Cv } from '~/db/schema';
import type { CvCreateInput, CvGeneratedContentParsed } from '~/schema';

export const useCv = (id: string) => {
  const key = id ? `/api/cv/${id}` : null;
  const { data, error, isLoading, mutate } = useSWR<{ cv: Cv | null }>(key, swrFetcher);

  return { cv: data?.cv ?? null, error, isLoading: key ? isLoading : false, mutate };
};

export type CreateCvResult =
  { success: true; cv: Cv } | { success: false; error: string; fieldErrors?: Record<string, string> };

export const createCv = async (input: CvCreateInput): Promise<CreateCvResult> => {
  const response = await fetch('/api/cv', {
    method: 'POST',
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

  return { success: true, cv: body.data.cv as Cv };
};

export type GenerateCvResult =
  { success: true; cv: Cv } | { success: false; error: string; fieldErrors?: Record<string, string> };

export const generateCv = async (id: string): Promise<GenerateCvResult> => {
  const response = await fetch(`/api/cv/${id}/generate`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
  });

  const body = await response.json().catch(() => ({}));

  if (!response.ok) {
    return {
      success: false,
      error: body.error?.message || 'Request failed',
      fieldErrors: body.error?.details?.fieldErrors,
    };
  }

  return { success: true, cv: body.data.cv as Cv };
};

export type SaveCvContentResult =
  { success: true; cv: Cv } | { success: false; error: string; fieldErrors?: Record<string, string> };

export const saveCvContent = async (
  id: string,
  generatedContent: CvGeneratedContentParsed
): Promise<SaveCvContentResult> => {
  const response = await fetch(`/api/cv/${id}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ generatedContent }),
  });

  const body = await response.json().catch(() => ({}));

  if (!response.ok) {
    return {
      success: false,
      error: body.error?.message || 'Request failed',
      fieldErrors: body.error?.details?.fieldErrors,
    };
  }

  return { success: true, cv: body.data.cv as Cv };
};
