import { createHmac, timingSafeEqual } from 'node:crypto';

export type WebhookHeaders = {
  svixId?: string | null;
  svixTimestamp?: string | null;
  svixSignature?: string | null;
  webhookToken?: string | null;
};

export const verifyWebhookToken = (expected: string | undefined, received: string | null | undefined): boolean => {
  if (!expected || !received) return false;

  const a = Buffer.from(expected);
  const b = Buffer.from(received);

  if (a.length !== b.length) return false;

  return timingSafeEqual(a, b);
};

export const computeSvixSignature = (
  secret: string,
  svixId: string,
  svixTimestamp: string,
  rawBody: string
): string => {
  const secretBytes = Buffer.from(secret.replace('whsec_', ''), 'base64');
  const signedContent = `${svixId}.${svixTimestamp}.${rawBody}`;

  return createHmac('sha256', secretBytes).update(signedContent).digest('base64');
};

export const verifySvixSignature = (
  secret: string | undefined,
  svixId: string | null | undefined,
  svixTimestamp: string | null | undefined,
  svixSignature: string | null | undefined,
  rawBody: string
): boolean => {
  if (!secret || !svixId || !svixTimestamp || !svixSignature) return false;

  const expected = computeSvixSignature(secret, svixId, svixTimestamp, rawBody);

  const candidates = svixSignature
    .split(' ')
    .map((part) => part.split(',')[1])
    .filter(Boolean);

  return candidates.some((candidate) => {
    const a = Buffer.from(expected);
    const b = Buffer.from(candidate);

    return a.length === b.length && timingSafeEqual(a, b);
  });
};

export const verifyWebhookRequest = (
  headers: WebhookHeaders,
  rawBody: string,
  env: { secret?: string; token?: string } = {
    secret: process.env.SUMOPOD_WEBHOOK_SECRET,
    token: process.env.SUMOPOD_WEBHOOK_TOKEN,
  }
): boolean => {
  if (verifySvixSignature(env.secret, headers.svixId, headers.svixTimestamp, headers.svixSignature, rawBody)) {
    return true;
  }

  return verifyWebhookToken(env.token, headers.webhookToken);
};
