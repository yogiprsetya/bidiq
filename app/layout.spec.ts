import { existsSync } from 'node:fs';
import path from 'node:path';
import { afterEach, describe, expect, it, vi } from 'vitest';

vi.mock('next/font/google', () => ({
  Inter: () => ({ className: 'inter', variable: '--font-sans' }),
}));

const appDir = import.meta.dirname;

const imageUrls = (images: unknown): string[] => {
  if (!images) return [];

  const list = Array.isArray(images) ? images : [images];

  return list.map((image) =>
    typeof image === 'string' ? image : String((image as { url?: unknown }).url ?? image)
  );
};

const loadMetadata = async () => {
  vi.resetModules();

  const { metadata } = await import('./layout');

  return metadata;
};

describe('RootLayout metadata', () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it('falls back to localhost when NEXT_PUBLIC_SITE_URL is unset', async () => {
    vi.stubEnv('NEXT_PUBLIC_SITE_URL', '');

    const metadata = await loadMetadata();

    expect(String(metadata.metadataBase)).toBe('http://localhost:3000/');
  });

  it('builds metadataBase from NEXT_PUBLIC_SITE_URL', async () => {
    vi.stubEnv('NEXT_PUBLIC_SITE_URL', 'https://bidiq.id');

    const metadata = await loadMetadata();

    expect(String(metadata.metadataBase)).toBe('https://bidiq.id/');
  });

  it('shares the og image on openGraph and twitter', async () => {
    const metadata = await loadMetadata();
    const twitter = metadata.twitter;

    expect(imageUrls(metadata.openGraph?.images)).toContain('/brand/bidiq-og-1200x630.png');
    expect(twitter && 'card' in twitter ? twitter.card : undefined).toBe('summary_large_image');
    expect(imageUrls(twitter?.images)).toContain('/brand/bidiq-og-1200x630.png');
  });

  it('sets indonesian title, description, and locale', async () => {
    const metadata = await loadMetadata();

    expect(metadata.title).toMatch(/bidiq/i);
    expect(metadata.description).toBeTruthy();
    expect(metadata.openGraph?.locale).toBe('id_ID');
    expect(metadata.openGraph?.siteName).toBe('bidiq');
  });

  it('ships brand icons through the file convention', async () => {
    expect(existsSync(path.join(appDir, 'icon.png'))).toBe(true);
    expect(existsSync(path.join(appDir, 'apple-icon.png'))).toBe(true);
    expect(existsSync(path.join(appDir, 'favicon.ico'))).toBe(false);
  });

  it('exposes the brand theme color to the browser chrome', async () => {
    vi.resetModules();

    const { viewport } = await import('./layout');

    expect(viewport.themeColor).toBe('#1868DB');
  });
});
