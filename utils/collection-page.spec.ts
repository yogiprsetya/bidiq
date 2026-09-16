import { describe, expect, it } from 'vitest';
import { buildCollectionKey, OUT_OF_RANGE_MESSAGE, readPageMeta, resolvePageState } from './collection-page';

describe('buildCollectionKey', () => {
  it('returns the bare path when no filter is given', () => {
    expect(buildCollectionKey('/api/cv')).toBe('/api/cv');
    expect(buildCollectionKey('/api/credit/history')).toBe('/api/credit/history');
  });

  it('omits page 1 so pre-pagination keys stay valid', () => {
    expect(buildCollectionKey('/api/cv', { limit: 3 })).toBe('/api/cv?limit=3');
    expect(buildCollectionKey('/api/cv', { limit: 10, page: 1 })).toBe('/api/cv?limit=10');
    expect(buildCollectionKey('/api/credit/history', { page: 1 })).toBe('/api/credit/history');
  });

  it('appends page above 1 after limit', () => {
    expect(buildCollectionKey('/api/cv', { limit: 10, page: 2 })).toBe('/api/cv?limit=10&page=2');
    expect(buildCollectionKey('/api/credit/history', { limit: 10, page: 3 })).toBe(
      '/api/credit/history?limit=10&page=3'
    );
  });

  it('builds the page on its own when no limit is given', () => {
    expect(buildCollectionKey('/api/cv', { page: 3 })).toBe('/api/cv?page=3');
  });

  it('treats page 0 as page 1', () => {
    expect(buildCollectionKey('/api/cv', { limit: 10, page: 0 })).toBe('/api/cv?limit=10');
  });
});

describe('readPageMeta', () => {
  it('reports the server page and hasNext', () => {
    expect(readPageMeta({ timestamp: 'x', pagination: { page: 2, limit: 10, hasNext: true } })).toEqual({
      page: 2,
      hasNext: true,
    });
  });

  it('defaults hasNext to false and page to undefined when there is no meta', () => {
    expect(readPageMeta(undefined)).toEqual({ page: undefined, hasNext: false });
    expect(readPageMeta({ timestamp: 'x' })).toEqual({ page: undefined, hasNext: false });
  });
});

describe('resolvePageState', () => {
  it('shows neither controls nor out-of-range copy on an empty first page', () => {
    expect(resolvePageState(0, 1)).toEqual({ isEmpty: true, isOutOfRange: false, showPagination: false });
  });

  it('keeps the controls on an empty later page so the user can go back', () => {
    expect(resolvePageState(0, 3)).toEqual({ isEmpty: true, isOutOfRange: true, showPagination: true });
  });

  it('shows the controls when there are rows', () => {
    expect(resolvePageState(4, 1)).toEqual({ isEmpty: false, isOutOfRange: false, showPagination: true });
    expect(resolvePageState(4, 2)).toEqual({ isEmpty: false, isOutOfRange: false, showPagination: true });
  });

  it('states the out-of-range copy', () => {
    expect(OUT_OF_RANGE_MESSAGE).toBe('Halaman ini kosong.');
  });
});
