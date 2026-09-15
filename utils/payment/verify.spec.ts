import { describe, expect, it } from 'vitest';
import {
  computeSvixSignature,
  isFreshTimestamp,
  verifySvixSignature,
  verifyWebhookRequest,
  verifyWebhookToken,
} from './verify';

const SECRET = Buffer.from('test-secret-key-1234567890').toString('base64');
const WHSEC = `whsec_${SECRET}`;

const freshTimestamp = () => String(Math.floor(Date.now() / 1000));

describe('verifyWebhookToken', () => {
  it('accepts matching token', () => {
    expect(verifyWebhookToken('whtok_abc', 'whtok_abc')).toBe(true);
  });

  it('rejects mismatched token', () => {
    expect(verifyWebhookToken('whtok_abc', 'whtok_xyz')).toBe(false);
  });

  it('rejects missing values', () => {
    expect(verifyWebhookToken(undefined, 'whtok_abc')).toBe(false);
    expect(verifyWebhookToken('whtok_abc', undefined)).toBe(false);
    expect(verifyWebhookToken('whtok_abc', null)).toBe(false);
  });
});

describe('verifySvixSignature', () => {
  it('accepts valid v1 signature', () => {
    const svixId = 'msg_123';
    const svixTimestamp = '1718712000';
    const rawBody = JSON.stringify({ event_type: 'payment.completed' });
    const sig = computeSvixSignature(WHSEC, svixId, svixTimestamp, rawBody);

    expect(verifySvixSignature(WHSEC, svixId, svixTimestamp, `v1,${sig}`, rawBody)).toBe(true);
  });

  it('accepts one of multiple space-separated signatures', () => {
    const svixId = 'msg_123';
    const svixTimestamp = '1718712000';
    const rawBody = '{"a":1}';
    const sig = computeSvixSignature(WHSEC, svixId, svixTimestamp, rawBody);

    expect(
      verifySvixSignature(WHSEC, svixId, svixTimestamp, `v1,AAAAAAAAAAAAAAAAAAAAAA== v1,${sig}`, rawBody)
    ).toBe(true);
  });

  it('rejects tampered body', () => {
    const svixId = 'msg_123';
    const svixTimestamp = '1718712000';
    const sig = computeSvixSignature(WHSEC, svixId, svixTimestamp, '{"a":1}');

    expect(verifySvixSignature(WHSEC, svixId, svixTimestamp, `v1,${sig}`, '{"a":2}')).toBe(false);
  });

  it('rejects missing headers', () => {
    expect(verifySvixSignature(WHSEC, null, 't', 'v1,x', '{}')).toBe(false);
    expect(verifySvixSignature(undefined, 'id', 't', 'v1,x', '{}')).toBe(false);
  });
});

describe('verifyWebhookRequest', () => {
  it('prefers svix signature when valid', () => {
    const svixId = 'msg_1';
    const svixTimestamp = freshTimestamp();
    const rawBody = '{"event_type":"payment.test"}';
    const sig = computeSvixSignature(WHSEC, svixId, svixTimestamp, rawBody);

    const ok = verifyWebhookRequest(
      { svixId, svixTimestamp, svixSignature: `v1,${sig}`, webhookToken: 'wrong' },
      rawBody,
      { secret: WHSEC, token: 'whtok_abc' }
    );

    expect(ok).toBe(true);
  });

  it('rejects a valid signature carrying a stale timestamp', () => {
    const svixId = 'msg_1';
    const svixTimestamp = '1718712000';
    const rawBody = '{"event_type":"payment.test"}';
    const sig = computeSvixSignature(WHSEC, svixId, svixTimestamp, rawBody);

    const ok = verifyWebhookRequest({ svixId, svixTimestamp, svixSignature: `v1,${sig}` }, rawBody, {
      secret: WHSEC,
      token: undefined,
    });

    expect(ok).toBe(false);
  });

  it('falls back to webhook token', () => {
    const ok = verifyWebhookRequest({ webhookToken: 'whtok_abc' }, '{}', {
      secret: WHSEC,
      token: 'whtok_abc',
    });

    expect(ok).toBe(true);
  });

  it('rejects when both invalid', () => {
    const ok = verifyWebhookRequest({ webhookToken: 'nope' }, '{}', {
      secret: WHSEC,
      token: 'whtok_abc',
    });

    expect(ok).toBe(false);
  });
});

describe('isFreshTimestamp', () => {
  const now = Date.UTC(2026, 5, 18, 12, 0, 0);

  it('accepts timestamps inside the tolerance window', () => {
    expect(isFreshTimestamp(String(now / 1000), now)).toBe(true);
    expect(isFreshTimestamp(String(now / 1000 - 299), now)).toBe(true);
    expect(isFreshTimestamp(String(now / 1000 + 299), now)).toBe(true);
  });

  it('rejects timestamps outside the tolerance window', () => {
    expect(isFreshTimestamp(String(now / 1000 - 301), now)).toBe(false);
    expect(isFreshTimestamp(String(now / 1000 + 301), now)).toBe(false);
  });

  it('rejects missing or non-numeric timestamps', () => {
    expect(isFreshTimestamp(null, now)).toBe(false);
    expect(isFreshTimestamp(undefined, now)).toBe(false);
    expect(isFreshTimestamp('', now)).toBe(false);
    expect(isFreshTimestamp('not-a-number', now)).toBe(false);
  });
});
