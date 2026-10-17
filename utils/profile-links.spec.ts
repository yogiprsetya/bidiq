import { describe, expect, it } from 'vitest';
import { normalizeLinks, upgradeLegacyLinks } from './profile-links';

describe('upgradeLegacyLinks', () => {
  it('maps string entries to { link, label: hostname }', () => {
    expect(upgradeLegacyLinks(['https://www.linkedin.com/in/yogi'])).toEqual([
      { link: 'https://www.linkedin.com/in/yogi', label: 'linkedin.com' },
    ]);
  });

  it('leaves object entries and non-arrays untouched', () => {
    const items = [{ link: 'https://a.com', label: 'A' }];

    expect(upgradeLegacyLinks(items)).toEqual(items);
    expect(upgradeLegacyLinks(undefined)).toBeUndefined();
  });

  it('leaves an unparseable legacy string as-is so validation rejects it', () => {
    expect(upgradeLegacyLinks(['not-a-url'])).toEqual(['not-a-url']);
  });
});

describe('normalizeLinks', () => {
  it('returns [] for non-arrays', () => {
    expect(normalizeLinks(undefined)).toEqual([]);
    expect(normalizeLinks('https://a.com')).toEqual([]);
  });

  it('upgrades legacy strings and keeps valid objects', () => {
    expect(normalizeLinks(['https://github.com/yogi', { link: 'https://x.dev', label: ' Site ' }])).toEqual([
      { link: 'https://github.com/yogi', label: 'github.com' },
      { link: 'https://x.dev', label: 'Site' },
    ]);
  });

  it('drops invalid, non-http(s) and label-less entries', () => {
    expect(
      normalizeLinks(['not-a-url', 'javascript:alert(1)', { link: 'https://a.com', label: '' }, { link: 5 }, null])
    ).toEqual([]);
  });

  it('truncates long labels to 50 chars and keeps the first 3 entries', () => {
    const items = [1, 2, 3, 4].map((n) => ({ link: `https://a${n}.com`, label: 'x'.repeat(60) }));
    const out = normalizeLinks(items);

    expect(out).toHaveLength(3);
    expect(out[0].label).toHaveLength(50);
  });
});
