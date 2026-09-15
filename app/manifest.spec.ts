import { existsSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';

const publicDir = path.join(import.meta.dirname, '..', 'public');

type ManifestIcon = { src: string; sizes: string; type: string; purpose?: string };

const loadManifest = async () => {
  const { default: manifest } = await import('./manifest');

  return manifest();
};

describe('manifest', () => {
  it('declares id standalone app with brand colors', async () => {
    const manifest = await loadManifest();

    expect(manifest.name).toMatch(/bidiq/i);
    expect(manifest.short_name).toBe('bidiq');
    expect(manifest.start_url).toBe('/');
    expect(manifest.lang).toBe('id');
    expect(manifest.display).toBe('standalone');
    expect(manifest.theme_color).toBe('#1868DB');
    expect(manifest.background_color).toBe('#FFFFFF');
  });

  it('ships any and maskable pwa icons', async () => {
    const manifest = await loadManifest();
    const icons = (manifest.icons ?? []) as ManifestIcon[];
    const purposeOf = (src: string) => icons.find((icon) => icon.src === src)?.purpose;

    expect(icons.map((icon) => icon.src)).toEqual([
      '/brand/bidiq-pwa-192.png',
      '/brand/bidiq-pwa-512.png',
      '/brand/bidiq-pwa-maskable-512.png',
    ]);
    expect(icons[0]).toMatchObject({ sizes: '192x192', type: 'image/png' });
    expect(icons[1]).toMatchObject({ sizes: '512x512', type: 'image/png' });
    expect(icons[2]).toMatchObject({ sizes: '512x512', type: 'image/png' });
    expect(purposeOf('/brand/bidiq-pwa-192.png')).toBe('any');
    expect(purposeOf('/brand/bidiq-pwa-512.png')).toBe('any');
    expect(purposeOf('/brand/bidiq-pwa-maskable-512.png')).toBe('maskable');
  });

  it('points every icon at an existing brand asset', async () => {
    const manifest = await loadManifest();
    const icons = (manifest.icons ?? []) as ManifestIcon[];

    const missing = icons.filter((icon) => !existsSync(path.join(publicDir, icon.src)));

    expect(missing).toEqual([]);
  });
});
