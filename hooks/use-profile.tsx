'use client';

import useSWR from 'swr';
import { httpClient, swrFetcher, toActionFailure, type ActionResult } from '~/config/http-client';
import type { Profile } from '~/db/schema';
import type { ProfileInput } from '~/schema';

export type ProfileData = Partial<Profile> | Partial<ProfileInput> | null | undefined;

export const isProfileEmpty = (profile: ProfileData): boolean => {
  if (!profile) return true;

  const hasFullName = !!profile.fullName?.trim();
  const hasHeadline = !!profile.headline?.trim();
  const hasSummary = !!profile.summary?.trim();
  const hasExperience = Array.isArray(profile.experience) && profile.experience.length > 0;
  const hasEducation = Array.isArray(profile.education) && profile.education.length > 0;
  const hasSkills = Array.isArray(profile.skills) && profile.skills.length > 0;

  const contact = profile.contact;
  const hasContact =
    !!contact &&
    (!!contact.email?.trim() ||
      !!contact.phone?.trim() ||
      !!contact.location?.trim() ||
      (Array.isArray(contact.links) && contact.links.length > 0));

  return (
    !hasFullName && !hasHeadline && !hasSummary && !hasExperience && !hasEducation && !hasSkills && !hasContact
  );
};

export const isProfileComplete = (profile: ProfileData): boolean => {
  if (!profile) return false;

  const hasFullName = !!profile.fullName?.trim();
  if (!hasFullName) return false;

  const hasExperience = Array.isArray(profile.experience) && profile.experience.length > 0;
  const hasEducation = Array.isArray(profile.education) && profile.education.length > 0;
  const hasSkills = Array.isArray(profile.skills) && profile.skills.length > 0;

  return hasExperience || hasEducation || hasSkills;
};

export const useProfile = () => {
  const { data, error, isLoading, mutate } = useSWR<{ profile: Profile | null }>('/api/profile', swrFetcher);
  const profile = data?.profile ?? null;

  return {
    profile,
    isProfileEmpty: isProfileEmpty(profile),
    isProfileComplete: isProfileComplete(profile),
    error,
    isLoading,
    mutate,
  };
};

export type UpsertProfileResult = ActionResult<{ profile: Profile }>;

export const upsertProfile = async (input: ProfileInput): Promise<UpsertProfileResult> => {
  try {
    const data = await httpClient.put<{ profile: Profile }>('/api/profile', input);

    return { success: true, profile: data.profile };
  } catch (error) {
    return toActionFailure(error);
  }
};
