import { describe, expect, it } from 'vitest';
import { collectionResponse, paginatedCollectionResponse, resourceResponse } from './api-response';

const cvs = [
  { id: '33333333-3333-4333-8333-333333333333', jobTitle: 'Frontend Engineer' },
  { id: '44444444-4444-4444-8444-444444444444', jobTitle: 'Backend Engineer' },
];

const history = [{ id: '55555555-5555-4555-8555-555555555555', amount: 10 }];

describe('paginatedCollectionResponse', () => {
  it('nests the collection under its name and adds meta.pagination', async () => {
    const response = paginatedCollectionResponse('cvs', cvs, { page: 1, limit: 2, hasNext: true });
    const body = await response.json();

    expect(response.status).toBe(200);
    expect(body.success).toBe(true);
    expect(body.data).toEqual({ cvs });
    expect(body.meta.pagination).toEqual({ page: 1, limit: 2, hasNext: true });
  });

  it('keeps meta.timestamp from the shared response meta', async () => {
    const response = paginatedCollectionResponse('cvs', cvs, { page: 1, limit: 2, hasNext: false });
    const body = await response.json();

    expect(body.meta.timestamp).toEqual(expect.any(String));
    expect(Number.isNaN(Date.parse(body.meta.timestamp))).toBe(false);
  });

  it('paginates any collection name', async () => {
    const response = paginatedCollectionResponse('history', history, { page: 2, limit: 5, hasNext: false });
    const body = await response.json();

    expect(body.data).toEqual({ history });
    expect(body.meta.pagination).toEqual({ page: 2, limit: 5, hasNext: false });
  });

  it('returns an empty page with hasNext false', async () => {
    const response = paginatedCollectionResponse('cvs', [], { page: 99, limit: 10, hasNext: false });
    const body = await response.json();

    expect(response.status).toBe(200);
    expect(body.data).toEqual({ cvs: [] });
    expect(body.meta.pagination).toEqual({ page: 99, limit: 10, hasNext: false });
  });

  it('honours an explicit status code', async () => {
    const response = paginatedCollectionResponse('cvs', cvs, { page: 1, limit: 2, hasNext: false }, 201);

    expect(response.status).toBe(201);
  });

  it('carries no error key on success', async () => {
    const response = paginatedCollectionResponse('cvs', cvs, { page: 1, limit: 2, hasNext: false });
    const body = await response.json();

    expect(body.error).toBeUndefined();
  });
});

describe('existing response helpers (regression)', () => {
  it('collectionResponse stays unpaginated', async () => {
    const response = collectionResponse('cvs', cvs);
    const body = await response.json();

    expect(response.status).toBe(200);
    expect(body.success).toBe(true);
    expect(body.data).toEqual({ cvs });
    expect(body.meta.pagination).toBeUndefined();
    expect(body.meta.timestamp).toEqual(expect.any(String));
  });

  it('resourceResponse wraps a single resource', async () => {
    const response = resourceResponse('cv', cvs[0]);
    const body = await response.json();

    expect(body.data).toEqual({ cv: cvs[0] });
    expect(body.meta.pagination).toBeUndefined();
  });
});
