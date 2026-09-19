import { describe, expect, it } from 'vitest';
import { parseJsonBody } from './parse-json-body';

const jsonRequest = (body: string) =>
  new Request('http://localhost/api/things', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body,
  });

describe('parseJsonBody', () => {
  it('returns the parsed body for valid JSON', async () => {
    const parsed = await parseJsonBody(jsonRequest(JSON.stringify({ packageId: 'freshgrad' })));

    expect(parsed).toEqual({ body: { packageId: 'freshgrad' } });
  });

  it('returns a 400 error response for invalid JSON', async () => {
    const parsed = await parseJsonBody(jsonRequest('not-json{'));

    if (!('error' in parsed)) throw new Error('expected an error response');

    expect(parsed.error.status).toBe(400);

    const body = await parsed.error.json();

    expect(body.error.code).toBe('BAD_REQUEST');
    expect(body.error.message).toBe('Invalid JSON body');
  });

  it('returns a 400 error response for an empty body', async () => {
    const parsed = await parseJsonBody(jsonRequest(''));

    if (!('error' in parsed)) throw new Error('expected an error response');

    expect(parsed.error.status).toBe(400);
  });

  it('carries no error key on success', async () => {
    const parsed = await parseJsonBody(jsonRequest('{}'));

    expect('error' in parsed).toBe(false);
  });
});
